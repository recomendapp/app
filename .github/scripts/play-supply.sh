#!/usr/bin/env bash
# Runs `fastlane supply` with the given arguments, failing on any refusal from Google Play.
#
# Usage: play-supply.sh <supply arguments...>
#   Env: FASTLANE          the fastlane command, `bundle exec fastlane` by default
#        LISTING_OPTIONAL  true: if Google refuses the upload, retry it without the listing (text
#                          and images), so a bad listing never holds back a bundle
#
# fastlane's rescue_changes_not_sent_for_review is turned off: it commits an edit Google won't send
# for review on its own (after a rejection, for instance) and reports success, so the changes would
# wait in the Play Console unnoticed. Here that case commits the edit too, but with a warning.
set -euo pipefail

read -r -a FASTLANE <<< "${FASTLANE:-bundle exec fastlane}"
LOG=$(mktemp)
trap 'rm -f -- "$LOG"' EXIT

supply() { "${FASTLANE[@]}" supply "$@" --rescue_changes_not_sent_for_review false 2>&1 | tee "$LOG"; }

# Commits the edit, sent for review if Google allows it.
upload() {
  supply "$@" && return 0
  grep -q 'changesNotSentForReview' "$LOG" || return 1
  echo "::warning::Google Play won't send these changes for review on its own: they are committed, but send them for review from the Play Console (Publishing overview)."
  supply "$@" --changes_not_sent_for_review true
}

if upload "$@"; then
  exit 0
fi

if [ "${LISTING_OPTIONAL:-false}" == "true" ]; then
  echo "::warning::Google Play refused the upload with its listing: retrying without it. Fix the listing, then run Push Play Listing."
  if upload "$@" --skip_upload_metadata true --skip_upload_images true --skip_upload_screenshots true; then
    exit 0
  fi
fi

echo "::error::Google Play refused the upload: see the fastlane output above."
exit 1
