import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { DRIZZLE_SERVICE, type DrizzleService } from '../../common/modules/drizzle/drizzle.module';
import {
  tmdbPersonView,
  tmdbTvSeasonView,
  tmdbTvSeriesCredit,
  tmdbTvSeriesRole,
  tmdbTvSeriesView,
} from '@libs/db/schemas';
import { and, asc, eq, sql } from 'drizzle-orm';
import type { DbTransaction } from '@libs/db';
import type { User } from '../auth/auth.service';
import type { SupportedLocale } from '@libs/i18n';
import { TvSeriesDto } from './dto/tv-series.dto';
import {
  ListInfiniteTvSeriesCastingDto,
  ListInfiniteTvSeriesCastingQueryDto,
  TvSeriesCastingDto,
} from './dto/tv-series-credits.dto';
import { parseResponseDto } from '../../utils/parse-response-dto';
import { decodeCursor, encodeCursor } from '../../utils/cursor';
import {
  type CastingCursor,
  CastingCursorSchema,
  castingCursorWhere,
  castingOrderBy,
} from '../../utils/casting-cursor';
import { TvSeasonCompactDto } from './seasons/tv-seasons.dto';

@Injectable()
export class TvSeriesService {
  constructor(@Inject(DRIZZLE_SERVICE) private readonly db: DrizzleService) {}

  async get({
    tvSeriesId,
    currentUser,
    locale,
  }: {
    tvSeriesId: number;
    currentUser: User | null;
    locale: SupportedLocale;
  }): Promise<TvSeriesDto> {
    return await this.db.transaction(async (tx) => {
      await tx.execute(sql`SELECT set_config('app.current_language', ${locale}, true)`);
      if (currentUser) {
        await tx.execute(sql`SELECT set_config('app.current_user_id', ${currentUser.id}, true)`);
      }

      const [tvSeries] = await tx
        .select()
        .from(tmdbTvSeriesView)
        .where(eq(tmdbTvSeriesView.id, tvSeriesId))
        .limit(1);

      if (!tvSeries) {
        throw new NotFoundException(`TV Series with id ${tvSeriesId} not found`);
      }

      return parseResponseDto(TvSeriesDto, tvSeries);
    });
  }

  async getSeasons({
    tvSeriesId,
    locale,
  }: {
    tvSeriesId: number;
    locale: SupportedLocale;
  }): Promise<TvSeasonCompactDto[]> {
    return await this.db.transaction(async (tx) => {
      await tx.execute(sql`SELECT set_config('app.current_language', ${locale}, true)`);

      const seasons = await tx
        .select({
          id: tmdbTvSeasonView.id,
          tvSeriesId: tmdbTvSeasonView.tvSeriesId,
          tvSeriesName: tmdbTvSeriesView.name,
          seasonNumber: tmdbTvSeasonView.seasonNumber,
          posterPath: tmdbTvSeasonView.posterPath,
          episodeCount: tmdbTvSeasonView.episodeCount,
          voteAverage: tmdbTvSeasonView.voteAverage,
          voteCount: tmdbTvSeasonView.voteCount,
        })
        .from(tmdbTvSeasonView)
        .innerJoin(tmdbTvSeriesView, eq(tmdbTvSeriesView.id, tmdbTvSeasonView.tvSeriesId))
        .where(eq(tmdbTvSeasonView.tvSeriesId, tvSeriesId))
        .orderBy(
          asc(sql`CASE WHEN ${tmdbTvSeasonView.seasonNumber} = 0 THEN 1 ELSE 0 END`),
          asc(tmdbTvSeasonView.seasonNumber),
        );

      return parseResponseDto(TvSeasonCompactDto, seasons);
    });
  }

  private getCastingQuery(tx: DbTransaction, tvSeriesId: number) {
    const aggregatedCastingSq = tx
      .select({
        tvSeriesId: tmdbTvSeriesCredit.tvSeriesId,
        personId: tmdbTvSeriesCredit.personId,
        order: sql<number | null>`MIN(${tmdbTvSeriesRole.order})`.as('min_order'),
        roles: sql<Pick<typeof tmdbTvSeriesRole.$inferSelect, 'character' | 'order'>[]>`
          COALESCE(
            jsonb_agg(
              jsonb_build_object(
                'character', ${tmdbTvSeriesRole.character},
                'order', ${tmdbTvSeriesRole.order}
              ) ORDER BY ${tmdbTvSeriesRole.order} ASC
            ) FILTER (WHERE ${tmdbTvSeriesRole.creditId} IS NOT NULL),
            '[]'::jsonb
          )
        `.as('roles_agg'),
      })
      .from(tmdbTvSeriesCredit)
      .leftJoin(tmdbTvSeriesRole, eq(tmdbTvSeriesRole.creditId, tmdbTvSeriesCredit.id))
      .where(
        and(eq(tmdbTvSeriesCredit.tvSeriesId, tvSeriesId), eq(tmdbTvSeriesCredit.job, 'Actor')),
      )
      .groupBy(tmdbTvSeriesCredit.tvSeriesId, tmdbTvSeriesCredit.personId)
      .as('aggregated_casting');

    const qb = tx
      .select({
        tvSeriesId: aggregatedCastingSq.tvSeriesId,
        personId: aggregatedCastingSq.personId,
        order: aggregatedCastingSq.order,
        roles: aggregatedCastingSq.roles,
        person: {
          id: tmdbPersonView.id,
          name: tmdbPersonView.name,
          gender: tmdbPersonView.gender,
          profilePath: tmdbPersonView.profilePath,
        },
      })
      .from(aggregatedCastingSq)
      .innerJoin(tmdbPersonView, eq(tmdbPersonView.id, aggregatedCastingSq.personId))
      .$dynamic();

    return { qb, aggregatedCastingSq };
  }

  async getCasting({
    tvSeriesId,
    locale,
  }: {
    tvSeriesId: number;
    locale: SupportedLocale;
  }): Promise<TvSeriesCastingDto[]> {
    return await this.db.transaction(async (tx) => {
      await tx.execute(sql`SELECT set_config('app.current_language', ${locale}, true)`);

      const { qb, aggregatedCastingSq } = this.getCastingQuery(tx, tvSeriesId);
      const castingData = await qb.orderBy(...castingOrderBy(aggregatedCastingSq));

      return parseResponseDto(TvSeriesCastingDto, castingData);
    });
  }

  async getCastingInfinite({
    tvSeriesId,
    query,
    locale,
  }: {
    tvSeriesId: number;
    query: ListInfiniteTvSeriesCastingQueryDto;
    locale: SupportedLocale;
  }): Promise<ListInfiniteTvSeriesCastingDto> {
    return await this.db.transaction(async (tx) => {
      await tx.execute(sql`SELECT set_config('app.current_language', ${locale}, true)`);

      const { per_page, cursor, include_total_count } = query;
      const cursorData = cursor ? decodeCursor(cursor, CastingCursorSchema) : null;

      const { qb, aggregatedCastingSq } = this.getCastingQuery(tx, tvSeriesId);

      const [results, totalCount] = await Promise.all([
        qb
          .where(cursorData ? castingCursorWhere(aggregatedCastingSq, cursorData) : undefined)
          .orderBy(...castingOrderBy(aggregatedCastingSq))
          .limit(per_page + 1),
        !cursorData && include_total_count ? this.countCasting(tx, tvSeriesId) : undefined,
      ]);

      const hasNextPage = results.length > per_page;
      const paginatedResults = hasNextPage ? results.slice(0, per_page) : results;
      const lastItem = paginatedResults[paginatedResults.length - 1];

      return parseResponseDto(
        ListInfiniteTvSeriesCastingDto,
        {
          data: paginatedResults,
          meta: {
            next_cursor: hasNextPage
              ? encodeCursor<CastingCursor>({ value: lastItem.order, id: lastItem.personId })
              : null,
            per_page,
            total_results: totalCount,
          },
        },
        { excludeExtraneousValues: true },
      );
    });
  }

  private async countCasting(tx: DbTransaction, tvSeriesId: number) {
    const [{ count }] = await tx
      .select({ count: sql<number>`cast(count(DISTINCT ${tmdbTvSeriesCredit.personId}) as int)` })
      .from(tmdbTvSeriesCredit)
      .innerJoin(tmdbPersonView, eq(tmdbPersonView.id, tmdbTvSeriesCredit.personId))
      .where(
        and(eq(tmdbTvSeriesCredit.tvSeriesId, tvSeriesId), eq(tmdbTvSeriesCredit.job, 'Actor')),
      );
    return count;
  }
}
