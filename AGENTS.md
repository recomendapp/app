# Recomend — guide for AI agents

Nx monorepo run with Bun, for Recomend: a social app to discover, recommend and organise films and
TV series. The repository is **public** (AGPL-3.0). Humans read [CONTRIBUTING.md](./CONTRIBUTING.md);
this file is what an agent needs before touching the code. Each area adds its own `AGENTS.md`:
[apps/api](./apps/api/AGENTS.md), [apps/mobile](./apps/mobile/AGENTS.md),
[libs/query-client](./libs/query-client/AGENTS.md), [.github](./.github/AGENTS.md).

## Layout

- `apps/api`: NestJS REST API (versioned `v1`) and MCP tools, Drizzle on Postgres.
- `apps/web`: Next.js (App Router, `[lang]` routes, next-intl).
- `apps/mobile`: Expo app for iOS and Android (Expo Router, use-intl).
- `apps/worker`, `apps/notify`: queue processors (search indexing, notifications).
- `apps/postgres`: the Postgres image.
- `libs/api-js`: TypeScript SDK **generated** from the API's OpenAPI spec (gitignored, never edit it).
- `libs/query-client`: TanStack Query keys, options, mutations and hooks shared by web and mobile.
- `libs/db` (schemas), `libs/i18n` (dictionaries), `libs/ui` (web components), `libs/testing`.

## Commands

- `bun install`, then `bun start` to serve everything (`bun start --skip-nx-cache` if a cached
  generated SDK looks stale).
- `bunx nx run <project>:<target>`: `typecheck`, `test`, `lint`, `build`.
- `bunx nx run api:test-integration`: API integration tests against a real Postgres (needs Docker).
- `bunx nx run api-js:generate`: regenerates the SDK after any API change. Its downstream builds can
  still come from a stale cache: add `--skip-nx-cache` when in doubt.

## Rules that apply everywhere

- **Language**: code, comments, docs, commits and pull requests in English. Comments only for real
  traps; the rationale goes in the commit or pull request.
- **Secrets**: never commit one, the repository is public. CI reads them from `INFISICAL_*` secrets;
  local values live in untracked `.env.local` files.
- **Git**: commit, push or open a pull request only when asked. See "Pull requests" below.
- **Compatibility**: installed mobile builds keep calling the API for months. Never change or remove
  what an existing route returns; add a new route or field instead.
- **Translations** (`libs/i18n/src/lib/dictionaries/<locale>.json`): `en-US` is the reference and
  every locale must have the same keys, placeholders and tags (`dictionaries.spec.ts`). `fr-FR` is
  written by hand; only French dictionaries may branch on `{gender, select}`, with the noun gender
  hard-coded at the call site.
- **Production** is deployed through a separate GitOps repository: never change it from here.

## Pull requests

The squash commit is the pull request: its title becomes the subject on `main`, its description the
body. Both are permanent once merged.

- **Title**: Conventional Commits, `type(scope): what it does`, lower case and imperative, saying
  what changes for the user or the code, not how:
  `fix(mobile): give the share sheet a margin on iPad`. The type is a release decision for the
  mobile app (`fix` patch, `feat` minor, `!` major, others release nothing): see CONTRIBUTING's
  Versioning. The scope is free, usually the app or lib (`mobile`, `api`, `web`, `db`), or none
  when it spans several.
- **Body**: the sections of `.github/pull_request_template.md`, which `gh pr create --body` or
  `--fill` skips: write them yourself.
  - **Summary**: what changes and why, in bullets; the trade-offs and what is left out.
  - **Release**: for `apps/mobile`, whether it ships as an OTA update or a native build and why;
    for the API, what old builds still get.
  - **Test plan**: checkboxes, ticked only for what was actually run.
  - `Closes #<issue>` when one exists.
- **Keep it true**: after a rebase, a squash or a scope change, update the title and body before the
  merge. A body that describes an earlier state ends up on `main` as is.
- **One change per pull request**. A stack of dependent pull requests goes through `gh stack`, so
  each one gets CI.
- **Labels**: the `area: *` labels are set from the paths by `.github/labeler.yml`; don't add type
  labels, the title carries the type.
