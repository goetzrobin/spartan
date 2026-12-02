#!/usr/bin/env bash
set -euo pipefail

: "${ZEROPS_TOKEN:?ZEROPS_TOKEN is not set}"
: "${ZEROPS_PROJECT_ID:?ZEROPS_PROJECT_ID is not set}"

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
MODE="$1"

names() {
	local list
	list=$(zcli service list -P "$ZEROPS_PROJECT_ID")
	grep -oE '\bpr[0-9]+\b' <<<"$list" | sort -u || true
}

exists() {
	local found
	found=$'\n'"$(names)"$'\n'
	[[ "$found" == *$'\n'"$1"$'\n'* ]]
}

case "$MODE" in
list)
	names
	;;
create)
	NAME="$2"
	if ! exists "$NAME"; then
		printf 'services:\n  - hostname: %s\n    type: static\n    enableSubdomainAccess: true\n' "$NAME" |
			zcli project service-import - -P "$ZEROPS_PROJECT_ID"
	fi
	;;
deploy)
	NAME="$2"
	SITE="$3"
	VERSION="$4"
	zcli service deploy "$NAME" -P "$ZEROPS_PROJECT_ID" --working-dir "$SITE" \
		--zerops-yaml-path "$HERE/zerops.yml" --setup preview --version-name "$VERSION"
	zcli service enable-subdomain "$NAME" -P "$ZEROPS_PROJECT_ID" ||
		echo "Enabling the subdomain failed; it may already be on. The address check decides."
	;;
delete)
	NAME="$2"
	if exists "$NAME"; then
		zcli service delete "$NAME" -P "$ZEROPS_PROJECT_ID" --confirm
	fi
	;;
*)
	echo "Unknown mode: $MODE" >&2
	exit 1
	;;
esac
