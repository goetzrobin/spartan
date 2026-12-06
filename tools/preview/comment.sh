#!/usr/bin/env bash
set -euo pipefail

MARKER='<!-- preview -->'
MODE="$1"
PR="$2"

find_comment() {
	gh api "repos/$GITHUB_REPOSITORY/issues/$PR/comments" --paginate \
		--jq ".[] | select(.user.login == \"github-actions[bot]\" and (.body | startswith(\"$MARKER\"))) | \"\(.id) \(.updated_at)\"" |
		sed -n '1p'
}

FOUND=$(find_comment)
ID="${FOUND%% *}"

case "$MODE" in
updated-at)
	[ -n "$FOUND" ] && echo "${FOUND#* }"
	exit 0
	;;
upsert | update)
	BODY="$MARKER
$3"
	if [ -n "$ID" ]; then
		gh api -X PATCH "repos/$GITHUB_REPOSITORY/issues/comments/$ID" -f body="$BODY" >/dev/null
	elif [ "$MODE" = upsert ]; then
		gh api -X POST "repos/$GITHUB_REPOSITORY/issues/$PR/comments" -f body="$BODY" >/dev/null
	fi
	;;
*)
	echo "Unknown mode: $MODE" >&2
	exit 1
	;;
esac
