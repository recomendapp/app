import { and, asc, eq, gt, isNull, or, sql, type Column, type SQL } from 'drizzle-orm';
import { z } from 'zod';
import { type BaseCursor, baseCursorSchema } from './cursor';

export type CastingCursor = BaseCursor<number | null, number>;

export const CastingCursorSchema: z.ZodType<CastingCursor> = baseCursorSchema(
  z.number().nullable(),
  z.number(),
) as z.ZodType<CastingCursor>;

interface CastingColumns {
  order: SQL.Aliased<number | null>;
  personId: Column;
}

export function castingOrderBy({ order, personId }: CastingColumns) {
  return [sql`${order} ASC NULLS LAST`, asc(personId)];
}

export function castingCursorWhere({ order, personId }: CastingColumns, cursor: CastingCursor) {
  if (cursor.value === null) {
    return and(isNull(order), gt(personId, cursor.id));
  }
  return or(
    gt(order, cursor.value),
    and(eq(order, cursor.value), gt(personId, cursor.id)),
    isNull(order),
  );
}
