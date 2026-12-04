#!/usr/bin/env bash
# Print the tiny-copy-apply.sh path. Prefer repo mirror on Raider.
# Never use /cursor/stores/self — workers must use the ID-named store path.
#
# Store id (Place et Marque): bc-70187aca-1131-4491-acb5-3330346280f4
#
# Layouts:
#   Repo:   ~/Development/austenstrine_portfolio/ops/tooling/tiny-copy/…  (preferred)
#   Cloud:  /cursor/stores/<id>/scripts/…  AND  /cursor/stores/<id>/files/scripts/…
#   Raider: ~/.local/state/cursor/agent-stores/cursor_agent_stores/<id>/files/scripts/…
set -euo pipefail

STORE_ID="${TINY_COPY_STORE_ID:-bc-70187aca-1131-4491-acb5-3330346280f4}"
HERE=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
REPO_APPLY="${HOME}/Development/austenstrine_portfolio/ops/tooling/tiny-copy/tiny-copy-apply.sh"

CANDIDATES=(
	"$REPO_APPLY"
	"$HERE/tiny-copy-apply.sh"
	"${HOME}/.local/state/cursor/agent-stores/cursor_agent_stores/${STORE_ID}/files/scripts/tiny-copy-apply.sh"
	"/cursor/stores/${STORE_ID}/files/scripts/tiny-copy-apply.sh"
	"/cursor/stores/${STORE_ID}/scripts/tiny-copy-apply.sh"
)

for p in "${CANDIDATES[@]}"; do
	if [[ -f "$p" ]]; then
		printf '%s\n' "$p"
		exit 0
	fi
done

echo "tiny-copy-locate: FAIL: tiny-copy-apply.sh not found" >&2
echo "tiny-copy-locate: checked:" >&2
for p in "${CANDIDATES[@]}"; do
	echo "  - $p" >&2
done
echo "tiny-copy-locate: prefer repo: …/ops/tooling/tiny-copy/tiny-copy-apply.sh" >&2
echo "tiny-copy-locate: store secondary: …/${STORE_ID}/files/scripts/tiny-copy-apply.sh" >&2
exit 1
