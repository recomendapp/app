import { and, asc, desc, eq, gt, lt, or, sql, type Column, type SQL } from 'drizzle-orm';
import { z } from 'zod';
import { type BaseCursor, baseCursorSchema } from './cursor';

export type ImageCursor = BaseCursor<{ rank: number; vote: number }, number>;

export const ImageCursorSchema: z.ZodType<ImageCursor> = baseCursorSchema(
  z.object({ rank: z.number().int(), vote: z.number() }),
  z.number(),
) as z.ZodType<ImageCursor>;

interface ImageColumns {
  iso6391: Column;
  voteAverage: Column;
  id: Column;
}

/**
 * Needs the `LATERAL i18n.language() language(requested_language,
 * fallback_language, default_language)` join in the query.
 */
export function imageLanguageRank({ iso6391 }: ImageColumns): SQL<number> {
  return sql<number>`(
    CASE
      WHEN ${iso6391} = (language.requested_language).iso_639_1 THEN 1
      WHEN ${iso6391} = (language.fallback_language).iso_639_1 THEN 2
      WHEN ${iso6391} = (language.default_language).iso_639_1 THEN 3
      WHEN ${iso6391} IS NULL THEN 4
      ELSE 5
    END
  )`;
}

export function imageOrderBy(columns: ImageColumns) {
  return [asc(imageLanguageRank(columns)), desc(columns.voteAverage), asc(columns.id)];
}

export function imageCursorWhere(columns: ImageColumns, cursor: ImageCursor) {
  const rank = imageLanguageRank(columns);
  const vote = sql`${cursor.value.vote}::real`;
  return or(
    gt(rank, cursor.value.rank),
    and(
      eq(rank, cursor.value.rank),
      or(
        lt(columns.voteAverage, vote),
        and(eq(columns.voteAverage, vote), gt(columns.id, cursor.id)),
      ),
    ),
  );
}
