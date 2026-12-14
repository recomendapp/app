# libs/query-client — guide for AI agents

TanStack Query layer shared by `apps/web` and `apps/mobile`, on top of the generated SDK
`@libs/api-js`. Each domain has a folder `src/lib/<domain>/` with `<domain>Keys.ts`,
`<domain>Options.ts`, `<domain>Mutations.ts`, `<domain>Hooks.ts`, re-exported by its `index.ts`.

## Keys

- Keys nest under the resource: `movieKeys.details({ movieId })`, then
  `[...details, 'reviews', mode?, filters?]`.
- A list key takes `mode: 'paginated' | 'infinite'` and its `filters`, typed from the SDK's
  `…ListPaginatedData['query']` / `…ListInfiniteData['query']` (without `cursor` for infinite).
  Invalidating the bare key (no mode) reaches every variant.

## Options

- `queryOptions` / `infiniteQueryOptions` factories named `<resource>Options`,
  `<resource>PaginatedOptions`, `<resource>InfiniteOptions`.
- `queryFn`: call the SDK function, `if (error) throw error`, and throw when `data` is `undefined`.
- Ids are optional parameters guarded by `enabled: !!id` (and `!!userId` for per-user data).
- Infinite: `initialPageParam: undefined as string | undefined` and
  `getNextPageParam: (lastPage) => lastPage.meta.next_cursor || undefined`.
- Set `staleTime` per resource, like the neighbouring options of the same domain.

## Using the queries (web and mobile)

- Use `isPending` for a first load, not `isLoading`. `isLoading` is `isPending && isFetching`: a
  disabled query stays pending without fetching. So keep `isLoading` only where the query can be
  disabled while the UI shows (empty search term, guest user, id from another query), or the
  skeleton never ends.
- Once `isPending` is false the query succeeded or failed: handle `isError`. Action buttons (like,
  follow) must stay disabled until the data is defined, not just until loading ends.
- Destructure `isPending` without an alias, unless several queries or mutations share the scope
  (`isPending: isLikePending`).

After an API change, regenerate the SDK first (`bunx nx run api-js:generate`).
