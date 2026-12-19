#!/usr/bin/env bash
# Tests for play-release-notes.sh, against a fake store directory.
# Run: .github/scripts/play-release-notes.test.sh
set -euo pipefail

SCRIPT="$(cd "$(dirname "$0")" && pwd)/play-release-notes.sh"
TMP=$(mktemp -d)
trap 'rm -rf -- "${TMP:?}"' EXIT
export STORE_DIR="$TMP/store"

mkdir -p "$STORE_DIR/google/en-US" "$STORE_DIR/google/fr-FR" "$STORE_DIR/google/de-DE"
mkdir -p "$STORE_DIR/release-notes/default" "$STORE_DIR/release-notes/2.0.0" "$STORE_DIR/release-notes/2.1.0"
printf 'Bug fixes.\n' > "$STORE_DIR/release-notes/default/en-US.txt"
printf 'Corrections.\n' > "$STORE_DIR/release-notes/default/fr-FR.txt"
printf 'New profile.\n' > "$STORE_DIR/release-notes/2.0.0/en-US.txt"
# 500 accented characters: 1000 bytes, still within Play's limit.
printf 'é%.0s' {1..500} > "$STORE_DIR/release-notes/2.0.0/fr-FR.txt"
printf 'x%.0s' {1..501} > "$STORE_DIR/release-notes/2.1.0/en-US.txt"

FAILURES=0
check() {
  local name="$1" want="$2" got="$3"
  if [ "$got" == "$want" ]; then
    echo "ok:   $name"
  else
    echo "FAIL: $name"
    printf '    want: %s\n    got:  %s\n' "$want" "$got"
    FAILURES=$((FAILURES + 1))
  fi
}
run() { "$SCRIPT" "$1" "$TMP/out-$1" > "$TMP/log-$1"; }
# files <dir>: its files' paths relative to it, space-separated.
files() { (cd "$1" && find . -type f | sed 's|^\./||' | sort | tr '\n' ' ' | sed 's/ $//'); }

run 1.0.0
check "falls back to the default notes" "Bug fixes." "$(cat "$TMP/out-1.0.0/en-US/changelogs/default.txt")"
check "writes no trailing newline" "10" "$(wc -c < "$TMP/out-1.0.0/en-US/changelogs/default.txt" | tr -d ' ')"
check "leaves out a locale without any notes" "en-US/changelogs/default.txt fr-FR/changelogs/default.txt" "$(files "$TMP/out-1.0.0")"
check "warns about the locale without notes" "1" "$(grep -c '::warning::No release notes for de-DE' "$TMP/log-1.0.0")"

run 2.0.0
check "takes the version's notes" "New profile." "$(cat "$TMP/out-2.0.0/en-US/changelogs/default.txt")"
check "counts characters, not bytes" "$(cat "$STORE_DIR/release-notes/2.0.0/fr-FR.txt")" "$(cat "$TMP/out-2.0.0/fr-FR/changelogs/default.txt")"

run 2.1.0
check "falls back when over the limit" "Bug fixes." "$(cat "$TMP/out-2.1.0/en-US/changelogs/default.txt")"
check "warns when over the limit" "1" "$(grep -c "::warning::.*2.1.0/en-US.txt is over Google Play's 500 characters" "$TMP/log-2.1.0")"

if [ "$FAILURES" -gt 0 ]; then
  echo "$FAILURES failure(s)"
  exit 1
fi
echo "All tests passed"
