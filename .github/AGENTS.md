# .github — guide for AI agents

CI and mobile release pipelines. The release flow is described in CONTRIBUTING's "Shipping the
mobile app": `mobile-router.yml` plans each release and calls the build, record and store workflows.

- **Secrets** come from Infisical and are named `INFISICAL_*`. Write key files to `$RUNNER_TEMP`
  and delete them in an `if: always()` cleanup step.
- **A side step never fails a release**: anything after a store upload (recording the binary, store
  metadata, review submission, release notes) runs in a job of its own or can't fail the build job,
  and warns (`::warning::`) instead of erroring when it gives up.
- **Runners**: `xcode-27` is a GitHub-hosted macOS image; Android builds fall back to
  `ubuntu-latest`, which is tight on memory.
- **Scripts** in `scripts/` are bash, each with a `*.test.sh` run by `workflows-check.yml` together
  with `shellcheck` and `actionlint`. Add a test with every new script, and run both linters (e.g.
  through Docker: `koalaman/shellcheck`, `rhysd/actionlint`).
- Release workflows refuse re-runs: their plan could be stale. Re-run Mobile Router instead.
