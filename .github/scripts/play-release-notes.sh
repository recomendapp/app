#!/usr/bin/env bash
# Writes Google Play's "What's new" for a version, as <out dir>/<locale>/changelogs/default.txt (the
# layout fastlane supply reads, next to the listing), one per locale of the Play listing.
#
# Usage: play-release-notes.sh <version> <out dir>
#   Env: STORE_DIR   apps/mobile/store by default
#
# Each locale takes store/release-notes/<version>/<locale>.txt, else store/release-notes/default/
# <locale>.txt: the same files as the App Store. It never fails the release it runs in: notes over
# Play's limit fall back to the default ones, and a locale without any notes is left out.
set -euo pipefail

VERSION="${1:?version required}"
OUT="${2:?out dir required}"
STORE_DIR="${STORE_DIR:-$(cd "$(dirname "$0")/../../apps/mobile/store" && pwd)}"
MAX_CHARS=500

# Play counts characters, not bytes.
export LC_ALL=C.UTF-8

for LISTING in "$STORE_DIR"/google/*/; do
  LOCALE=$(basename "$LISTING")
  NOTES="$STORE_DIR/release-notes/$VERSION/$LOCALE.txt"
  DEFAULT="$STORE_DIR/release-notes/default/$LOCALE.txt"
  if [ -f "$NOTES" ]; then
    TEXT=$(cat "$NOTES")
    if [ "${#TEXT}" -gt "$MAX_CHARS" ]; then
      echo "::warning::$NOTES is over Google Play's $MAX_CHARS characters: $VERSION ships the default $LOCALE notes there."
      NOTES="$DEFAULT"
    fi
  else
    NOTES="$DEFAULT"
  fi
  if [ ! -f "$NOTES" ]; then
    echo "::warning::No release notes for $LOCALE, not even $DEFAULT: Google Play gets none for it."
    continue
  fi
  mkdir -p "$OUT/$LOCALE/changelogs"
  printf '%s' "$(cat "$NOTES")" > "$OUT/$LOCALE/changelogs/default.txt"
  echo "$LOCALE: ${NOTES#"$STORE_DIR"/}"
done
