---
name: add-list-endpoint
description: Add a list resource to the API (all, paginated and infinite routes) and expose it to web and mobile through libs/query-client. Use when adding or paginating a list endpoint, or switching a client list to infinite scrolling.
---

# Add a list endpoint

The reference module is `apps/api/src/app/playlists/members/`: read it first and copy its shape.
The rules behind each step are in `apps/api/AGENTS.md` and `libs/query-client/AGENTS.md`.

## 1. Decide which routes

- `GET …/xs/infinite` for any list a client scrolls. Always.
- `GET …/xs/paginated` only if a screen shows numbered pages.
- `GET …/xs` (`listAll`) only for a small bounded set.
- If a route already exists with another shape, add the new one next to it: installed mobile builds
  keep calling the old one.

## 2. DTOs (`<module>.dto.ts`)

1. `BaseListXsQueryDto`: filters, `sort_by` (an enum) and `sort_order` (`SortOrder`), with defaults.
2. `ListInfiniteXsQueryDto extends IntersectionType(BaseListXsQueryDto, CursorPaginationQueryDto)`,
   and the same with `PaginationQueryDto` for the paginated route.
3. `ListInfiniteXsDto extends CursorPaginatedResponseDto<XDto>` (or `PaginatedResponseDto`), with
   `@ApiProperty({ type: () => [XDto] })`, `@Type(() => XDto)` on `data` and the constructor.
4. `@ApiSchema({ name })` on each class, named without the `Dto` suffix. The name becomes the SDK
   type, so check it doesn't collide with another schema.

## 3. Service

1. One private method builds the base query: the join, the `where` and the `orderBy`, shared by
   every route so they sort the same way.
2. The `orderBy` ends with a unique column (usually `id`) as tiebreaker. Every column in it must be
   deterministic for a given request.
3. `listInfinite`:
   - decode the cursor with a zod schema, `decodeCursor(cursor, schema)`, built with
     `baseCursorSchema(value, id)` or a custom `z.object` when the sort has several columns;
   - add the keyset condition matching the **whole** `orderBy`, column by column: for
     `a ASC, b DESC, id ASC` after `(a0, b0, id0)`, that is
     `a > a0 OR (a = a0 AND (b < b0 OR (b = b0 AND id > id0)))`. Flip the operators when
     `sort_order` flips. A nullable sort column needs `NULLS LAST` and its own branch (see
     `utils/casting-cursor.ts`); a computed sort value must be selected so the cursor can carry it
     (see `utils/image-cursor.ts`);
   - fetch `per_page + 1` rows, slice to `per_page`, and encode the next cursor from the last row
     kept, with every value of the `orderBy`;
   - count only on the first page, when `include_total_count` is set.
4. Localised data: run everything in a transaction starting with
   `set_config('app.current_language', locale, true)`.
5. Permissions: call the module's assert helper at the top of the method, not a guard.
6. Return through `parseResponseDto(Dto, data, { excludeExtraneousValues: true })`.

## 4. Controller

`@Get('xs/infinite')` with `AuthGuard` or `OptionalAuthGuard`, `@ApiOkResponse({ type })`, and a
body that only calls the service. Declare the static routes (`xs/paginated`, `xs/infinite`) so
they aren't captured by a `:param` route.

## 5. MCP tool

If the module has a `*.tool.ts`, expose the list there too, through the same service method.

## 6. Integration tests (`*.service.integration.spec.ts`)

- Walk every page with a small `per_page` and compare the result with the full list in the
  expected order. Seed data where the sort columns tie, and where the id order differs from the
  sort order, or a wrong cursor still passes.
- Check filters, an empty list, another parent's rows not leaking, and the permission errors.
- Run: `bunx nx run api:test-integration` (Docker needed).

## 7. SDK and query-client

1. `bunx nx run api-js:generate --skip-nx-cache`.
2. In `libs/query-client/src/lib/<domain>/`:
   - the key: `[...details, 'xs', mode, filters]` with `mode: 'paginated' | 'infinite'`, filters
     typed from the SDK's `…ListInfiniteData['query']` without `cursor`;
   - `xsInfiniteOptions` with `infiniteQueryOptions`, following `playlistMembersInfiniteOptions`;
   - invalidations in the mutations use the bare key, which reaches every mode.
3. `bunx nx run query-client:typecheck`.

## 8. Clients

- Mobile: `useInfiniteQuery`, `LegendList` with `onEndReached` calling `fetchNextPage` when
  `hasNextPage && !isFetchingNextPage`, `data.pages.flatMap((p) => p.data)`.
- Web: the same query with the existing infinite list components.
- First load on `isPending`, error state on `isError`.
- Check the apps you touched: `bunx nx run mobile:typecheck`, `bunx nx run web:build` (web has no
  typecheck target).

## 9. Before the pull request

- The OpenAPI schema only gains routes and schemas: nothing existing changes.
- Title: `feat(api): …` if users get something new, `fix(api): …` for a correction. Touching
  `apps/mobile` releases the app, so the type is also the release bump.
