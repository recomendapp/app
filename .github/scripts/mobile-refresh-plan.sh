#!/usr/bin/env bash
# Decides which platforms need a refresh build: a native build of the current version, with the
# runtime already in the stores, so new installs start on it instead of downloading OTA updates.
# A platform needs one when a release has been OTA-only there for at least <min days>.
#
# Usage: mobile-refresh-plan.sh <min days>
# Run at the root of a main checkout with its tags. Writes `version=` and `platforms=` (none, ios,
# android or both) to $GITHUB_OUTPUT.
set -euo pipefail

MIN_DAYS="$1"
NOW="${NOW:-$(date +%s)}"
SEMVER='^[0-9]+\.[0-9]+\.[0-9]+$'

fail() { echo "::error::$*"; exit 1; }
older_than() { [ "$1" != "$2" ] && [ "$(printf '%s\n%s\n' "$1" "$2" | sort -V | head -1)" == "$1" ]; }

[[ $MIN_DAYS =~ ^[0-9]+$ ]] || fail "Min days must be a whole number, not '$MIN_DAYS'."
VERSION=$(jq -r '."apps/mobile" // empty' .release-please-manifest.json)
[[ $VERSION =~ $SEMVER ]] || fail "Can't read the mobile version from .release-please-manifest.json (got '$VERSION')."
git rev-parse -q --verify "refs/tags/mobile@v$VERSION" > /dev/null || fail "$VERSION isn't tagged yet."

RELEASES=$(git tag -l 'mobile@v*' | sed 's/^mobile@v//' | grep -E "$SEMVER" | sort -V)

REFRESH=()
for PLATFORM in ios android; do
  FILE="apps/mobile/.eas-fingerprint-$PLATFORM"
  [ -s "$FILE" ] || fail "$FILE is missing or empty."
  NATIVE=$(awk '{ print $2 }' "$FILE" | sort -V | tail -1)

  if ! older_than "$NATIVE" "$VERSION"; then
    echo "$PLATFORM: $NATIVE is in the stores, up to date"
    continue
  fi

  # The first release the stores' binary misses: new installs have lacked it since then.
  FIRST=""
  while read -r RELEASE; do
    if older_than "$NATIVE" "$RELEASE"; then FIRST="$RELEASE"; break; fi
  done <<< "$RELEASES"
  DAYS=$(( (NOW - $(git log -1 --format=%ct "mobile@v$FIRST")) / 86400 ))

  if [ "$DAYS" -ge "$MIN_DAYS" ]; then
    echo "$PLATFORM: $NATIVE is in the stores, $FIRST came $DAYS days ago -> refresh build of $VERSION"
    REFRESH+=("$PLATFORM")
  else
    echo "$PLATFORM: $NATIVE is in the stores, $FIRST came $DAYS days ago -> wait until $MIN_DAYS"
  fi
done

case "${REFRESH[*]:-}" in
  "") PLATFORMS=none ;;
  "ios android") PLATFORMS=both ;;
  *) PLATFORMS="${REFRESH[0]}" ;;
esac
echo "Refresh: $PLATFORMS"
echo "version=$VERSION" >> "$GITHUB_OUTPUT"
echo "platforms=$PLATFORMS" >> "$GITHUB_OUTPUT"
