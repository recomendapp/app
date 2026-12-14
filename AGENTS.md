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
- **Git**: commit, push or open a pull request only when asked. Pull request titles follow
  Conventional Commits, and the type is a release decision for the mobile app (`fix` patch, `feat`
  minor, `!` major, others release nothing): see CONTRIBUTING's Versioning. The squash commit is the
  pull request's title and body, so keep the body accurate.
- **Compatibility**: installed mobile builds keep calling the API for months. Never change or remove
  what an existing route returns; add a new route or field instead.
- **Translations** (`libs/i18n/src/lib/dictionaries/<locale>.json`): `en-US` is the reference and
  every locale must have the same keys, placeholders and tags (`dictionaries.spec.ts`). `fr-FR` is
  written by hand; only French dictionaries may branch on `{gender, select}`, with the noun gender
  hard-coded at the call site.
- **Production** is deployed through a separate GitOps repository: never change it from here.
