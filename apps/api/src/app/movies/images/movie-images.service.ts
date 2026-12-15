import { Inject, Injectable } from '@nestjs/common';
import { and, eq, sql } from 'drizzle-orm';
import { imageType, tmdbMovieImage } from '@libs/db/schemas';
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
  ListInfiniteMovieImagesDto,
  ListInfiniteMovieImagesQueryDto,
  ListPaginatedMovieImagesDto,
  ListPaginatedMovieImagesQueryDto,
} from './movie-images.dto';

@Injectable()
export class MovieImagesService {
  constructor(@Inject(DRIZZLE_SERVICE) private readonly db: DrizzleService) {}

  private getListBaseQuery(movieId: number, type?: (typeof imageType.enumValues)[number]) {
    const whereConditions = [eq(tmdbMovieImage.movieId, movieId)];
    if (type) {
      whereConditions.push(eq(tmdbMovieImage.type, type));
    }
    return and(...whereConditions);
  }

  async listPaginated({
    movieId,
    query,
    locale,
  }: {
    movieId: number;
    query: ListPaginatedMovieImagesQueryDto;
    locale: SupportedLocale;
  }): Promise<ListPaginatedMovieImagesDto> {
    return await this.db.transaction(async (tx) => {
      await tx.execute(sql`SELECT set_config('app.current_language', ${locale}, true)`);

      const { per_page, page, type } = query;
      const offset = (page - 1) * per_page;

      const baseWhereClause = this.getListBaseQuery(movieId, type);

      const [rows, [{ count: totalCount }]] = await Promise.all([
        tx
          .select({ movie_image: tmdbMovieImage })
          .from(tmdbMovieImage)
          .innerJoin(
            sql`LATERAL i18n.language() language(requested_language, fallback_language, default_language)`,
            sql`true`,
          )
          .where(baseWhereClause)
          .orderBy(...imageOrderBy(tmdbMovieImage))
          .limit(per_page)
          .offset(offset),

        tx
          .select({ count: sql<number>`cast(count(*) as int)` })
          .from(tmdbMovieImage)
          .where(baseWhereClause),
      ]);

      return parseResponseDto(
        ListPaginatedMovieImagesDto,
        {
          data: rows.map((row) => row.movie_image),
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
    movieId,
    query,
    locale,
  }: {
    movieId: number;
    query: ListInfiniteMovieImagesQueryDto;
    locale: SupportedLocale;
  }): Promise<ListInfiniteMovieImagesDto> {
    return await this.db.transaction(async (tx) => {
      await tx.execute(sql`SELECT set_config('app.current_language', ${locale}, true)`);

      const { per_page, cursor, type } = query;
      const cursorData = cursor ? decodeCursor(cursor, ImageCursorSchema) : null;

      const baseWhereClause = this.getListBaseQuery(movieId, type);

      const finalWhereClause = cursorData
        ? and(baseWhereClause, imageCursorWhere(tmdbMovieImage, cursorData))
        : baseWhereClause;

      const fetchLimit = per_page + 1;

      const results = await tx
        .select({ movie_image: tmdbMovieImage, language_rank: imageLanguageRank(tmdbMovieImage) })
        .from(tmdbMovieImage)
        .innerJoin(
          sql`LATERAL i18n.language() language(requested_language, fallback_language, default_language)`,
          sql`true`,
        )
        .where(finalWhereClause)
        .orderBy(...imageOrderBy(tmdbMovieImage))
        .limit(fetchLimit);

      const hasNextPage = results.length > per_page;
      const paginatedResults = hasNextPage ? results.slice(0, per_page) : results;

      let nextCursor: string | null = null;
      if (hasNextPage) {
        const last = paginatedResults[paginatedResults.length - 1];
        nextCursor = encodeCursor({
          value: { rank: last.language_rank, vote: last.movie_image.voteAverage },
          id: last.movie_image.id,
        });
      }

      return parseResponseDto(
        ListInfiniteMovieImagesDto,
        {
          data: paginatedResults.map((row) => row.movie_image),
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
