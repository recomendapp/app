# apps/api — guide for AI agents

NestJS API on Fastify, Drizzle on Postgres. Copy the closest existing module rather than inventing
a structure: `src/app/playlists/members/` has all three list routes with a correct keyset cursor.

## Where logic goes

- **Services hold the logic**, controllers only map HTTP to a service call. Permission checks are
  helpers called from services (e.g. `assertPlaylistRole` in `playlists/playlists.permission.ts`),
  not NestJS guards: guards only resolve the user (`AuthGuard`, `OptionalAuthGuard`). That keeps the
  checks testable and reachable from the MCP tools.
- **MCP tools** (`*.tool.ts`, `@McpController`) call the same services as the controllers.
- Localised data: run the query in a transaction that first sets
  `set_config('app.current_language', locale, true)`, with `locale` from `@CurrentLocale()`.
- Responses go through `parseResponseDto(Dto, data, { excludeExtraneousValues: true })`.

## Lists

A list resource exposes up to three routes, each backed by a service method of the same name:

| Route                | Service         | Query DTO                                             | Response DTO                                       |
| -------------------- | --------------- | ----------------------------------------------------- | -------------------------------------------------- |
| `GET …/xs`           | `listAll`       | `ListAllXsQueryDto`                                   | `XDto[]`                                           |
| `GET …/xs/paginated` | `listPaginated` | `ListPaginatedXsQueryDto` (`PaginationQueryDto`)      | `ListPaginatedXsDto` (`PaginatedResponseDto`)      |
| `GET …/xs/infinite`  | `listInfinite`  | `ListInfiniteXsQueryDto` (`CursorPaginationQueryDto`) | `ListInfiniteXsDto` (`CursorPaginatedResponseDto`) |

- Filters and sorting go in a `BaseListXsQueryDto`, combined with the pagination DTO through
  `IntersectionType`. Every DTO gets an `@ApiSchema({ name })` without the `Dto` suffix.
- **Paginated**: `page` and `per_page` (max 100), with `total_results` and `total_pages`.
- **Infinite**: keyset pagination, never offsets. Fetch `per_page + 1` rows to know whether a next
  page exists. The cursor encodes the sort value and a unique tiebreaker (`encodeCursor`), is decoded
  with a zod schema (`decodeCursor(cursor, baseCursorSchema(...))`, a malformed cursor is a 400), and
  the `ORDER BY` must end with that tiebreaker so pages never overlap or skip rows. Mind `NULL`s in
  the sort column (`NULLS LAST` plus a matching cursor condition). `total_results` only on the first
  page, when `include_total_count` is set.
- Clients use the infinite routes for scrolling lists; keep `listAll` for small bounded sets.

## Tests

Each service has a `*.service.integration.spec.ts` against a real database (`TestDatabase` from
`@libs/testing`). For an infinite list, walk every page and check the order, the tiebreak and the
end of the list.

## After changing the API

Regenerate the SDK (`bunx nx run api-js:generate`) and update `libs/query-client`. Keep existing
routes as they are for installed mobile builds (see the root `AGENTS.md`).
