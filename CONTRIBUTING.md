# Contributing to Recomend

Thanks for your interest in contributing! This project is open source under the [AGPL-3.0-or-later](./LICENSE) license.

## Reporting issues

- Search existing issues before opening a new one.
- Include steps to reproduce, expected vs. actual behavior, and relevant environment details (platform: web/mobile, OS, app version).

## Submitting a pull request

1. Fork the repository and create your branch from `main`.
2. Follow the existing code style and conventions in the file(s) you touch.
3. Keep pull requests focused on a single change.
4. Make sure the project builds and lints locally (`bun run lint`, `bun run test`) before opening the PR.
5. PR titles must follow [Conventional Commits](https://www.conventionalcommits.org/) (checked automatically, see `.github/workflows/pr-title.yml`).
6. Fill in the template's sections (Summary, Release, Test plan): the description becomes the squash commit's body. The labels for the areas you touched are added automatically.

## Versioning

Releases are cut by [Release Please](https://github.com/googleapis/release-please) from the commits
on `main`, and the version they carry is the one the mobile app ships to the stores. Only commits
that touch `apps/mobile/` count towards it -- Release Please splits the history per package path, so
a change confined to the web app or to a library releases nothing.

The type in the pull request title is what decides the bump:

| Title                                      | Bump                        |
| ------------------------------------------ | --------------------------- |
| `fix:`, `perf:`, `revert:`                 | patch -- `1.8.0` -> `1.8.1` |
| `feat:`                                    | minor -- `1.8.0` -> `1.9.0` |
| `feat!:`, or a `BREAKING CHANGE:` footer   | major -- `1.8.0` -> `2.0.0` |
| `chore:`, `ci:`, `docs:`, `refactor:`, ... | nothing is released         |

Which makes the type a release decision, not a label. `feat` is for a capability a user would notice
and that belongs in the release notes; `fix` for everything else that ships; `!` only when old builds
stop working, or should -- an API contract they can no longer honour, a forced update through the
minimum-version gate.

The squash commit is the pull request: its title becomes the subject Release Please reads, and its
description becomes the body. The title is checked on every pull request (`.github/workflows/pr-title.yml`);
any scope, or none, is accepted.

`bump-minor-pre-major` and `bump-patch-for-minor-pre-major` in `release-please-config.json` only apply
**below 1.0.0**. They are there for a package that would start at `0.x`, and have no effect on mobile.

To force an exact version, end the pull request description with a `Release-As:` footer:

```
Release-As: 2.0.0
```

## Shipping the mobile app

A `mobile@v*` tag starts `.github/workflows/mobile-router.yml`, which ships each platform one of two
ways, decided by the app's fingerprint (`runtimeVersion: { policy: 'fingerprint' }`):

| The fingerprint...                      | Release of main's version                | Older release (`release/mobile-*`) |
| --------------------------------------- | ---------------------------------------- | ---------------------------------- |
| matches the newest binary in the stores | OTA update, reaching those binaries only | OTA update, same                   |
| matches an older binary in the stores   | native build, store submission           | OTA update, same                   |
| matches none                            | native build, store submission           | fails -- nothing is shipped        |

A release is "older" when its version is below the one in `main`'s `.release-please-manifest.json`:
a patch from a maintenance branch, or an old tag run again. A release of main's version only goes
out as an OTA onto the newest binary: on an older one's runtime, it would miss the current binary
and every new install.

Every binary that shipped is recorded on its version's GitHub release, as a
`runtime-<platform>-<runtime>.txt` asset: each successful native build attaches the runtime read
from the binary itself, once it is uploaded to the stores, with the workflow's own token
(`.github/scripts/mobile-ledger.sh`). Keep immutable releases off in the repository settings: they
would refuse an asset added after the release is published. Uploads skip EAS Submit, whose queue can take hours:
iOS goes to App Store Connect with `altool` (the API's `INFISICAL_APP_STORE_CONNECT_*` secrets, an
App Manager key), Android to Google Play's production track through its API
(`INFISICAL_GOOGLE_PLAY_PUBLISHER_B64`, a base64 service account key allowed to release; the worker's
`GOOGLE_PLAY_RELEASE_READER_B64` only reads). Running the router by hand on a tag with
`force_native` (`ios`, `android` or `both`) builds those platforms for the stores even when an OTA
would do, and leaves the others alone.
The build workflows only run through the router.

A binary counts as shipped once it is submitted. If it never goes live (rejected, or never released
in App Store Connect), later JS-only releases still go to its runtime, which no user has: delete its
asset from the release, and the next release goes native again.

An OTA never replaces a newer version: if the binary, or the latest update on its runtime, is already
past the release's version, the router fails for that platform; if it's already at that version
(the tag run again), there is nothing to ship. Releases run one at a time, in the order they started:
each run waits for the earlier ones, so it plans once their binaries are recorded. A run waits six
hours at most; past that it fails, and you run it again.

Never re-run a release from the Actions page: its plan may be stale, so the router refuses it. Run
Mobile Router again on the tag instead, and it plans again. Tags up to `mobile@v1.8.1` carry an older
router, which reads the binaries from files on `main` that no longer exist: it fails on those, so
ship from a newer tag or a maintenance branch.

**Mobile Release Check** runs the same plan on every pull request into `release/mobile-*` and on
Release Please's pull request into `main`, so a release that would fail at tag time can't be merged;
into `main`, its summary shows which platforms will go to the stores. The router checks again at tag
time, since EAS can get a newer update in between.

Only a native build is reported to the API's version policy. An OTA leaves the binary, and the
`x-app-version` it sends, as they were -- so after a `1.8.1` OTA, phones still report `1.8.0`, and the
stores go from `1.8.0` to whichever version next needs a binary. Whether that version is breaking is
judged per platform, against that platform's previous binary in the stores, not the previous tag. So
a break that went out by OTA protects nobody until the next binary, and that binary then forces the
update on every older one, even those already running the new JS.

OTA updates fix the apps already installed; new installs should start on the current version.
**Mobile Refresh Build** runs every Monday: on each platform where a release has been OTA-only for
14 days or more, it rebuilds the current version for the stores (`force_native`). The binary keeps
the runtime already out, so the next OTA reaches it and the older binaries alike.

### Patching a version that is already out

To fix `1.7.0` after `1.8.0` shipped:

1. Run **Start Mobile Maintenance Branch** with `1.7.0`. It creates `release/mobile-1.7.x` from the
   `mobile@v1.7.0` tag, with `main`'s `.github/` on top -- a tag runs the workflows as they are at the
   tagged commit, and the old ones would not know how to ship a patch. Release Please only cuts patches
   there, even from a `feat:` commit.
2. Open a `fix(mobile): ...` pull request against `release/mobile-1.7.x`, and merge it once Mobile
   Release Check passes.
3. Release Please opens `1.7.1` on that branch; merging it tags `mobile@v1.7.1`, and the router sends
   it as an OTA to the `1.7.0` binaries only. It fails instead if the fix touched native code, or if a
   newer release already went out as an OTA on the same runtime: patch that newer version then.
4. Bring the fix to `main` too, for the next release there.

Only the latest patch of a line can be patched: after `1.7.2`, no version is left to patch `1.7.1`'s
binaries with. Fix `1.7.2` instead, and move older binaries to the stores with the version policy.

An app that never applies the OTA keeps running the flaw. To shut it out, mark the first store
version that contains the fix as breaking in `system.version_policy`, which forces every older binary
to update from the stores.

### The App Store listing

The listing lives in `apps/mobile/store.config.ts`: texts per locale, keywords, categories, age
rating, App Review details and the screenshots in `apps/mobile/store/apple/`. After each native iOS
build, Mobile Router runs `.github/workflows/push-ios-metadata.yml`:

1. `eas metadata:push` creates the App Store version from `apps/mobile/package.json` if it doesn't
   exist yet, and fills it from that file.
2. `.github/scripts/asc-submit-for-review.mts` waits for Apple to process the build (usually 5 to 30
   minutes), attaches it to the version and submits the version for review.
3. Once approved, the version waits for its release (`automaticRelease: false`): test the build on
   TestFlight meanwhile, then press **Release** in App Store Connect. A broken build just stays
   unreleased until a fix replaces it.

OTA releases create no store version, so they push nothing. Change the listing in a pull request,
not in App Store Connect: the next release would overwrite the edit. A failed push or submission
leaves the build and its record alone: finish it by hand in App Store Connect.

- **What's New**: put the notes for a version in `apps/mobile/store/release-notes/<version>/<locale>.txt`
  (`en-US.txt`, `fr-FR.txt`), written for users, and merge them into `main` in a pull request of
  their own before Release Please's: Release Please rewrites its branch on every push to `main`, which
  would drop a commit added to it. Without them, the version gets the generic ones in
  `store/release-notes/default/`; Mobile Release Check warns about it on Release Please's pull request
  when a platform ships a native build. Google Play uses the same files (500 characters at most there).
- **Secrets**: the review phone number and demo password come from `INFISICAL_APP_STORE_REVIEW_PHONE`
  and `INFISICAL_APP_STORE_REVIEW_DEMO_PASSWORD`, never from the repository.
- **By hand**: the release itself, plus what EAS Metadata doesn't cover: App Privacy, pricing and
  availability, and content rights.

`eas metadata:pull` (from `apps/mobile`, with the variables of `.env.local` exported: EAS CLI doesn't
load it) writes what App Store Connect holds to `store.config.json`, to compare with the file.

### The Google Play listing

The listing lives in `apps/mobile/store/google/<locale>/`, in fastlane's layout: `title.txt`,
`short_description.txt` (80 characters), `full_description.txt` and `images/`. It goes out with each
release, through fastlane `supply` (`.github/scripts/play-supply.sh`), uploading only the images whose
checksum changed:

- **Native Android build**: one edit carries the bundle, the version's release notes (from the same
  files as the App Store, `.github/scripts/play-release-notes.sh`) and the listing, sent to review
  together. If Google refuses it, the bundle and its notes are uploaded again without the listing,
  with a warning: a bad listing never holds back a release.
- **Android OTA release**: no bundle, so Mobile Router runs `.github/workflows/push-play-listing.yml`
  when the listing changed since the previous release. Never from a maintenance release.
- **By hand**: run Push Play Listing to correct the listing between releases. It pushes the listing
  of the branch it runs on, unreleased changes included.

When Google won't send an edit for review on its own (after a rejection, for instance), the edit is
committed all the same and the job warns: send it for review from the Play Console.

`fastlane supply init --metadata_path store/google` (from `apps/mobile`, with the publisher key)
downloads what Google Play holds, to compare with the files.

## The showcase stack

Screenshots need a realistic account without touching anyone's data. `bun showcase` runs a local
stack of fictional data in place of the dev one: the same `docker-compose.yaml`, ports and
credentials, but its own Compose project (`recomend-showcase`) and data (`tmp/showcase/`). Once it is
up, `bun start` serves it unchanged.

- `bun showcase up` stops the dev stack, starts the showcase, migrates and seeds it.
- `bun showcase down` stops it and starts the dev stack again, its data untouched.
- `bun showcase seed` replaces the showcase's data with a fresh seed; `bun showcase reset` deletes it
  and starts over.
- Sign in as `alex@example.com` with the password the seed prints, new at each seed. The other
  accounts (`maya`, `theo`, `jules`...) share it, with `example.com` addresses that reach nobody.

The seed refuses any database but the showcase's: `up` marks it with a comment when it creates it.

**Films and series** come from `libs/db/showcase/tmdb/`, one JSON file per TMDB table, never from
the TMDB API. They hold the titles listed in `libs/db/showcase/selection.json`, their English, French
and original-language translations, their first six cast members and their directors (creators too,
for series). To change the selection, edit that file and extract again from production, read-only:

```sh
kubectl port-forward -n backend pod/postgres-0 25432:5432   # with the infra repo's kubeconfig
SHOWCASE_SOURCE_URL=postgres://<user>:<password>@127.0.0.1:25432/<db> bun showcase extract
```

**People and their activity** are in `libs/db/showcase/users.ts`: ratings, reviews, recommendations,
playlists, watchlists and follows, with fixed ids so that a screen can be opened by deep link, and
dates counted back from the seed so that the feed always looks recent. Their avatars are drawn at
each seed with DiceBear's Lorelei style (CC0: no credit needed, store screenshots included) and
uploaded to the local RustFS, so no image is stored in git.

Search covers users and playlists only: films, series and people are indexed by `db-sync`, which the
showcase doesn't run.

### Onboarding screenshots

The onboarding tour comes from the API (`GET /v1/ui/onboarding`), which picks its images in
`libs/assets/static/onboarding/<version>/<locale>/<platform>/<device>/`: the highest version up to
the app's, so a folder merged before its release reaches no installed app until that version ships.

```sh
bun showcase up
bun showcase capture --version 1.20.0 [--platform ios|android] [--build]
```

The capture serves its own API on port 19101 (`bun start` can keep running), builds the development variant in
Release against it (`--build`, or the first time), and drives it with Maestro
(`apps/mobile/.maestro/showcase/capture.yaml`): one sign-in, then every screen by deep link. It runs
on dedicated simulators (iPhone 17 Pro Max, iPad Pro 13", iPhone Duo) and the
`SHOWCASE_ANDROID_AVD` emulator (`Medium_Phone_API_37.0` by default), in English, dark, at 9:41, then
frames each screenshot into a WebP mockup. Take the version from Release Please's pull request and
merge the new folder in its own pull request before it, like the release notes. Never delete a
folder an installed version may still fall back to.

### Store screenshots

```sh
bun showcase capture --store [--platform ios|android] [--build]
```

Captures the same screens on the iPhone, iPad, iPhone Duo (outer display) and Android phone, in English then French (the account
and the device switch language), and lays each out under its onboarding text
(`apps/api/src/assets/i18n/<locale>/onboarding.json`), on the app's dark background, at the sizes
the stores ask: `apps/mobile/store/apple/screenshot/<locale>/` and
`apps/mobile/store/google/<locale>/images/phoneScreenshots/`. The captions use the system font,
rendered by `apps/mobile/scripts/showcase-caption.swift` (macOS only). `--version` and `--store`
combine into a single run. The iPhone Duo set (`APP_IPHONE_DUO`) holds the outer display only: the
simulator doesn't unfold.

## License of contributions

By submitting a pull request, you agree that your contribution is licensed under the project's [AGPL-3.0-or-later](./LICENSE) license.

## Questions

Open an issue or reach out at hello@recomend.app.
