---
name: prepare-mobile-release
description: Prepare a release of the mobile app before merging Release Please's pull request — check whether it ships as an OTA update or a native build, and write the store release notes. Use when asked to prepare, check or ship a mobile release, or to write What's New notes.
---

# Prepare a mobile release

Background: CONTRIBUTING's "Versioning" and "Shipping the mobile app", and `apps/mobile/AGENTS.md`.
Never merge, tag or run a workflow yourself: report, and let the user do it.

## 1. Find the release

```sh
gh pr list --label "autorelease: pending" --json number,title,headRefName,url
```

The title gives the version (`chore(main): release mobile 1.9.0`). Read its body: it lists the
commits going out. If a commit's type looks wrong (a `feat` that is really a fix, a breaking
change not marked `!`), say so: the version comes from those types.

## 2. Check the plan

Mobile Release Check runs on that pull request. Its "Plan the release" step prints one line per
platform, `<platform>: <fingerprint> -> <action>`, and a missing-notes warning for native releases:

```sh
gh pr checks <number>
gh run view <run-id> --log | grep -E "(ios|android): |release-notes"
```

So for each platform you know whether the release goes out as an OTA update or a native build. Tell
the user, and why if you can tell (a native dependency, `app.config.ts`, a config plugin). A
native build means a store review on iOS and a new binary for every user.

If the check fails, report its error; don't work around it.

## 3. Release notes (native builds only)

An OTA update shows no notes. For a native build, both stores take What's New from
`apps/mobile/store/release-notes/<version>/<locale>.txt`, else from `default/`.

1. Ask the user whether they want notes of their own; the default text is fine for a small release.
2. Write `en-US.txt` from the user-facing commits in the release pull request: a few short lines,
   no internal details, no ticket numbers. Then `fr-FR.txt`, written in natural French, not
   translated word for word, with a non-breaking space (U+00A0) before `?`, `!` and `:`. Add any
   other locale present in `default/`.
3. At most 500 characters each (Google Play's limit; the CI falls back to the default past it):
   `wc -m apps/mobile/store/release-notes/<version>/*.txt`.
4. These files go into `main` in a pull request of their own (`docs(mobile): release notes for
<version>`), merged **before** Release Please's. Never push them to Release Please's branch: it
   is rewritten on every push to `main`. Merging the notes rewrites that branch too, so the check
   runs again.

## 4. After the merge (if the user asks to follow it)

Merging Release Please's pull request tags `mobile@v<version>`, which starts Mobile Router:

```sh
gh run list --workflow mobile-router.yml --limit 3
gh run watch <run-id>
```

- A native iOS build is uploaded, its listing pushed, then submitted for review. The user still
  presses "Release" in App Store Connect once it's approved.
- A native Android build goes to the production track directly.
- On failure, never re-run the job from the Actions page: run Mobile Router again on the tag.
