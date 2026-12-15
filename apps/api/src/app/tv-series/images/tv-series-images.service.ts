import { Inject, Injectable } from '@nestjs/common';
import { and, eq, sql } from 'drizzle-orm';
import { imageType, tmdbTvSeriesImage } from '@libs/db/schemas';
import {
  DRIZZLE_SERVICE,
  type DrizzleService,
} from '../../../common/modules/drizzle/drizzle.module';
import type { SupportedLocale } from '@libs/i18n';
import { parseResponseDto } from '../../../utils/parse-response-dto';
import { decodeCursor, encodeCursor } from '../../../utils/cursor';
import {
  ImageCursorSchema,
  imageCursorWhere,
  imageLanguageRank,
  imageOrderBy,
} from '../../../utils/image-cursor';
import {
  ListInfiniteTvSeriesImagesDto,
  ListInfiniteTvSeriesImagesQueryDto,
  ListPaginatedTvSeriesImagesDto,
  ListPaginatedTvSeriesImagesQueryDto,
} from './tv-series-images.dto';

@Injectable()
export class TvSeriesImagesService {
  constructor(@Inject(DRIZZLE_SERVICE) private readonly db: DrizzleService) {}

  private getListBaseQuery(tvSeriesId: number, type?: (typeof imageType.enumValues)[number]) {
    const whereConditions = [eq(tmdbTvSeriesImage.tvSeriesId, tvSeriesId)];
    if (type) {
      whereConditions.push(eq(tmdbTvSeriesImage.type, type));
    }
    return and(...whereConditions);
  }

  async listPaginated({
    tvSeriesId,
    query,
    locale,
  }: {
    tvSeriesId: number;
    query: ListPaginatedTvSeriesImagesQueryDto;
    locale: SupportedLocale;
  }): Promise<ListPaginatedTvSeriesImagesDto> {
    return await this.db.transaction(async (tx) => {
      await tx.execute(sql`SELECT set_config('app.current_language', ${locale}, true)`);

      const { per_page, page, type } = query;
      const offset = (page - 1) * per_page;

      const baseWhereClause = this.getListBaseQuery(tvSeriesId, type);

      const [rows, [{ count: totalCount }]] = await Promise.all([
        tx
          .select({ tv_series_image: tmdbTvSeriesImage })
          .from(tmdbTvSeriesImage)
          .innerJoin(
            sql`LATERAL i18n.language() language(requested_language, fallback_language, default_language)`,
            sql`true`,
          )
          .where(baseWhereClause)
          .orderBy(...imageOrderBy(tmdbTvSeriesImage))
          .limit(per_page)
          .offset(offset),

        tx
          .select({ count: sql<number>`cast(count(*) as int)` })
          .from(tmdbTvSeriesImage)
          .where(baseWhereClause),
      ]);

      return parseResponseDto(
        ListPaginatedTvSeriesImagesDto,
        {
          data: rows.map((row) => row.tv_series_image),
          meta: {
            total_results: totalCount,
            total_pages: Math.ceil(totalCount / per_page),
            current_page: page,
            per_page,
          },
        },
        { excludeExtraneousValues: true },
      );
    });
  }

  async listInfinite({
    tvSeriesId,
    query,
    locale,
  }: {
    tvSeriesId: number;
    query: ListInfiniteTvSeriesImagesQueryDto;
    locale: SupportedLocale;
  }): Promise<ListInfiniteTvSeriesImagesDto> {
    return await this.db.transaction(async (tx) => {
      await tx.execute(sql`SELECT set_config('app.current_language', ${locale}, true)`);

      const { per_page, cursor, type } = query;
      const cursorData = cursor ? decodeCursor(cursor, ImageCursorSchema) : null;

      const baseWhereClause = this.getListBaseQuery(tvSeriesId, type);

      const finalWhereClause = cursorData
        ? and(baseWhereClause, imageCursorWhere(tmdbTvSeriesImage, cursorData))
        : baseWhereClause;

      const fetchLimit = per_page + 1;

      const results = await tx
        .select({
          tv_series_image: tmdbTvSeriesImage,
          language_rank: imageLanguageRank(tmdbTvSeriesImage),
        })
        .from(tmdbTvSeriesImage)
        .innerJoin(
          sql`LATERAL i18n.language() language(requested_language, fallback_language, default_language)`,
          sql`true`,
        )
        .where(finalWhereClause)
        .orderBy(...imageOrderBy(tmdbTvSeriesImage))
        .limit(fetchLimit);

      const hasNextPage = results.length > per_page;
      const paginatedResults = hasNextPage ? results.slice(0, per_page) : results;

      let nextCursor: string | null = null;
      if (hasNextPage) {
        const last = paginatedResults[paginatedResults.length - 1];
        nextCursor = encodeCursor({
          value: { rank: last.language_rank, vote: last.tv_series_image.voteAverage },
          id: last.tv_series_image.id,
        });
      }

      return parseResponseDto(
        ListInfiniteTvSeriesImagesDto,
        {
          data: paginatedResults.map((row) => row.tv_series_image),
          meta: {
            next_cursor: nextCursor,
            per_page,
          },
        },
        { excludeExtraneousValues: true },
      );
    });
  }
}
