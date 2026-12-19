# apps/mobile — guide for AI agents

Expo app (Expo Router, React Native), styled with `tw` and the theme from `providers/ThemeProvider`,
translated with use-intl. Data goes through `@libs/query-client` (see its `AGENTS.md` for
`isPending` and the query conventions). Long or horizontal lists use `LegendList` with
`onEndReached` for infinite queries.

## Releases

Read CONTRIBUTING's "Versioning" and "Shipping the mobile app" before touching release files.

- Only commits touching `apps/mobile/` release the app, and the pull request type picks the bump.
- Each release ships as an **OTA update** or a **native build**, decided by the app's fingerprint
  (`runtimeVersion: { policy: 'fingerprint' }`). Native dependencies, `app.config.ts`, config plugins
  and native folders change the fingerprint and force a store build; say so in the pull request.
- `apps/mobile/package.json`'s version is Release Please's: never bump it by hand.

## Store listings

- App Store: `store.config.ts` (EAS Metadata, loaded by Node's type stripping: plain TypeScript, no
  enum or namespace), screenshots in `store/apple/`. Pushed after each native iOS build, then the
  version is submitted for review; releasing it stays manual.
- Google Play: `store/google/<locale>/` in fastlane's layout. Ships with each release: in the same
  edit as the bundle on a native build, alone on an OTA release that changes it.
- Change listings in a pull request, never in the store consoles: the next push overwrites them.
- What's New for both stores: `store/release-notes/<version>/<locale>.txt` (500 characters at most
  for Google Play), else `store/release-notes/default/`. Merge them into `main` in their own pull
  request **before** Release Please's, which rewrites its branch on every push to `main`.
- The French texts use non-breaking spaces (U+00A0) before `?`, `!` and `:`: keep them.
