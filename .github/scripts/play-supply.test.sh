#!/usr/bin/env bash
# Tests for play-supply.sh, with a fake fastlane answering as Google Play.
# Run: .github/scripts/play-supply.test.sh
set -euo pipefail

SCRIPT="$(cd "$(dirname "$0")" && pwd)/play-supply.sh"
TMP=$(mktemp -d)
trap 'rm -rf -- "${TMP:?}"' EXIT

# Each call appends its arguments to $CALLS, then answers as $ANSWERS says, one word per call:
# ok, refused, or not_sent (Google won't send the edit for review on its own).
cat > "$TMP/fastlane" <<'EOF'
#!/usr/bin/env bash
echo "$*" >> "$CALLS"
N=$(wc -l < "$CALLS" | tr -d ' ')
read -r -a ANSWER <<< "$ANSWERS"
case "${ANSWER[$((N - 1))]:-ok}" in
  ok) echo "Successfully finished the upload to Google Play" ;;
  refused) echo "Google Api Error: Invalid request - APK specifies a version code that has already been used."; exit 1 ;;
  not_sent) echo "Google Api Error: Changes cannot be sent for review automatically. Please set the query parameter changesNotSentForReview to true."; exit 1 ;;
esac
EOF
chmod +x "$TMP/fastlane"

FAILURES=0
CASE=0
expect() {
  local name="$1" want_code="$2" want_calls="$3" want_log="$4" answers="$5" optional="${6:-false}" code=0 log
  CASE=$((CASE + 1))
  export CALLS="$TMP/calls-$CASE" ANSWERS="$answers"
  : > "$CALLS"
  log=$(FASTLANE="$TMP/fastlane" LISTING_OPTIONAL="$optional" "$SCRIPT" --track production 2>&1) || code=$?
  local calls
  calls=$(tr '\n' '|' < "$CALLS" | sed 's/|$//')
  if [ "$code" != "$want_code" ] || [ "$calls" != "$want_calls" ] || [[ $log != *"$want_log"* ]]; then
    echo "FAIL: $name (exit $code)"
    printf '    calls: %s\n    want:  %s\n' "$calls" "$want_calls"
    printf '    %s\n' "${log//$'\n'/$'\n'    }"
    FAILURES=$((FAILURES + 1))
  else
    echo "ok:   $name"
  fi
}

ARGS="supply --track production"
NO_RESCUE="--rescue_changes_not_sent_for_review false"
NOT_SENT="--changes_not_sent_for_review true"
NO_LISTING="--skip_upload_metadata true --skip_upload_images true --skip_upload_screenshots true"
ONCE="$ARGS $NO_RESCUE"
RETRY="$ONCE|$ARGS $NOT_SENT $NO_RESCUE"
LISTING_RETRY="$ONCE|$ARGS $NO_LISTING $NO_RESCUE"

expect "accepted upload" 0 "$ONCE" "Successfully finished" "ok"
expect "refusal fails, without a retry" 1 "$ONCE" "::error::Google Play refused the upload" "refused"
expect "not sent for review: committed with a warning" 0 "$RETRY" "::warning::Google Play won't send these changes for review" "not_sent ok"
expect "refused even without review" 1 "$RETRY" "::error::Google Play refused the upload" "not_sent refused"
expect "optional listing: retried without it" 0 "$LISTING_RETRY" "::warning::Google Play refused the upload with its listing" "refused ok" true
expect "optional listing: refused without it too" 1 "$LISTING_RETRY" "::error::Google Play refused the upload" "refused refused" true
expect "optional listing: accepted at once" 0 "$ONCE" "Successfully finished" "ok" true
expect "optional listing: not sent for review" 0 "$RETRY" "::warning::Google Play won't send" "not_sent ok" true

if [ "$FAILURES" -gt 0 ]; then
  echo "$FAILURES failure(s)"
  exit 1
fi
echo "All tests passed"
