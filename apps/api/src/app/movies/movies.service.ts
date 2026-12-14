import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { MovieDto } from './dto/movies.dto';
import { DRIZZLE_SERVICE, type DrizzleService } from '../../common/modules/drizzle/drizzle.module';
import { tmdbMovieCredit, tmdbMovieRole, tmdbMovieView, tmdbPersonView } from '@libs/db/schemas';
import { and, eq, sql } from 'drizzle-orm';
import type { User } from '../auth/auth.service';
import type { SupportedLocale } from '@libs/i18n';
import type { DbTransaction } from '@libs/db';
import {
  ListInfiniteMovieCastingDto,
  ListInfiniteMovieCastingQueryDto,
  MovieCastingDto,
} from './dto/movie-credits.dto';
import { parseResponseDto } from '../../utils/parse-response-dto';
import { decodeCursor, encodeCursor } from '../../utils/cursor';
import {
  type CastingCursor,
  CastingCursorSchema,
  castingCursorWhere,
  castingOrderBy,
} from '../../utils/casting-cursor';

@Injectable()
export class MoviesService {
  constructor(@Inject(DRIZZLE_SERVICE) private readonly db: DrizzleService) {}

  async get({
    movieId,
    currentUser,
    locale,
  }: {
    movieId: number;
    currentUser: User | null;
    locale: SupportedLocale;
  }): Promise<MovieDto> {
    return await this.db.transaction(async (tx) => {
      await tx.execute(sql`SELECT set_config('app.current_language', ${locale}, true)`);
      if (currentUser) {
        await tx.execute(sql`SELECT set_config('app.current_user_id', ${currentUser.id}, true)`);
      }

      const [movie] = await tx
        .select()
        .from(tmdbMovieView)
        .where(eq(tmdbMovieView.id, movieId))
        .limit(1);

      if (!movie) {
        throw new NotFoundException(`Movie with id ${movieId} not found`);
      }

      return parseResponseDto(MovieDto, movie);
    });
  }

  private getCastingQuery(tx: DbTransaction, movieId: number) {
    const aggregatedCastingSq = tx
      .select({
        movieId: tmdbMovieCredit.movieId,
        personId: tmdbMovieCredit.personId,
        order: sql<number | null>`MIN(${tmdbMovieRole.order})`.as('min_order'),
        roles: sql<Pick<typeof tmdbMovieRole.$inferSelect, 'character' | 'order'>[]>`
          COALESCE(
            jsonb_agg(
              jsonb_build_object(
                'character', ${tmdbMovieRole.character},
                'order', ${tmdbMovieRole.order}
              ) ORDER BY ${tmdbMovieRole.order} ASC
            ) FILTER (WHERE ${tmdbMovieRole.creditId} IS NOT NULL),
            '[]'::jsonb
          )
        `.as('roles_agg'),
      })
      .from(tmdbMovieCredit)
      .leftJoin(tmdbMovieRole, eq(tmdbMovieRole.creditId, tmdbMovieCredit.id))
      .where(and(eq(tmdbMovieCredit.movieId, movieId), eq(tmdbMovieCredit.job, 'Actor')))
      .groupBy(tmdbMovieCredit.movieId, tmdbMovieCredit.personId)
      .as('aggregated_casting');

    const qb = tx
      .select({
        movieId: aggregatedCastingSq.movieId,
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
    movieId,
    locale,
  }: {
    movieId: number;
    locale: SupportedLocale;
  }): Promise<MovieCastingDto[]> {
    return await this.db.transaction(async (tx) => {
      await tx.execute(sql`SELECT set_config('app.current_language', ${locale}, true)`);

      const { qb, aggregatedCastingSq } = this.getCastingQuery(tx, movieId);
      const castingData = await qb.orderBy(...castingOrderBy(aggregatedCastingSq));

      return parseResponseDto(MovieCastingDto, castingData);
    });
  }

  async getCastingInfinite({
    movieId,
    query,
    locale,
  }: {
    movieId: number;
    query: ListInfiniteMovieCastingQueryDto;
    locale: SupportedLocale;
  }): Promise<ListInfiniteMovieCastingDto> {
    return await this.db.transaction(async (tx) => {
      await tx.execute(sql`SELECT set_config('app.current_language', ${locale}, true)`);

      const { per_page, cursor, include_total_count } = query;
      const cursorData = cursor ? decodeCursor(cursor, CastingCursorSchema) : null;

      const { qb, aggregatedCastingSq } = this.getCastingQuery(tx, movieId);

      const [results, totalCount] = await Promise.all([
        qb
          .where(cursorData ? castingCursorWhere(aggregatedCastingSq, cursorData) : undefined)
          .orderBy(...castingOrderBy(aggregatedCastingSq))
          .limit(per_page + 1),
        !cursorData && include_total_count ? this.countCasting(tx, movieId) : undefined,
      ]);

      const hasNextPage = results.length > per_page;
      const paginatedResults = hasNextPage ? results.slice(0, per_page) : results;
      const lastItem = paginatedResults[paginatedResults.length - 1];

      return parseResponseDto(
        ListInfiniteMovieCastingDto,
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

  private async countCasting(tx: DbTransaction, movieId: number) {
    const [{ count }] = await tx
      .select({ count: sql<number>`cast(count(DISTINCT ${tmdbMovieCredit.personId}) as int)` })
      .from(tmdbMovieCredit)
      .innerJoin(tmdbPersonView, eq(tmdbPersonView.id, tmdbMovieCredit.personId))
      .where(and(eq(tmdbMovieCredit.movieId, movieId), eq(tmdbMovieCredit.job, 'Actor')));
    return count;
  }
}
