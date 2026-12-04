#!/usr/bin/env bash
# Keep graphify-out current vs git HEAD (cheap skip when fresh).
# Fail-open when graphify missing (common on cloud VMs).
# Soft-fail on rebuild errors (upstream TypeError Graph>float / extract bugs)
# so post-merge/post-checkout never paint merges red.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT"

GRAPH="graphify-out/graph.json"
STAMP="graphify-out/.agent_graphify_head"
FORCE=0
# Result flags (printed once at the end for agent-cli --json).
fresh=0
rebuilt=0
softFailed=0

usage() {
	cat <<'EOF'
Usage: ops/tooling/graphify-ensure.sh [--force]

Skip when graphify-out matches git HEAD (stamp). Else run graphify update .
(or extract . --code-only if graph missing). No LLM / API key.

Rebuild failures soft-exit 0 (warn, leave stamp untouched) so git hooks
never fail the merge/checkout. Re-run with --force after fixing graphifyy.

Always ends with a machine-readable result line:
  graphify-ensure: result graphPresent=… usable=… fresh=… rebuilt=… softFailed=…
EOF
}

emit_result() {
	local graphPresent=0 usable=0
	if [[ -f "$GRAPH" ]]; then
		graphPresent=1
		usable=1
	fi
	# Prefer true/false for agent-cli JSON parsers.
	local gp uf fr rb sf
	[[ "$graphPresent" -eq 1 ]] && gp=true || gp=false
	[[ "$usable" -eq 1 ]] && uf=true || uf=false
	[[ "$fresh" -eq 1 ]] && fr=true || fr=false
	[[ "$rebuilt" -eq 1 ]] && rb=true || rb=false
	[[ "$softFailed" -eq 1 ]] && sf=true || sf=false
	echo "graphify-ensure: result graphPresent=$gp usable=$uf fresh=$fr rebuilt=$rb softFailed=$sf"
}

for a in "$@"; do
	case "$a" in
		-h|--help|help) usage; exit 0 ;;
		--force) FORCE=1 ;;
		*) echo "graphify-ensure: unknown arg: $a" >&2; exit 2 ;;
	esac
done

# Tiny-copy / explicit opt-out: skip rebuild (hooks already short-circuit; this covers direct calls).
if [[ "${GRAPHIFY_HOOK_SKIP:-0}" == "1" || "${TINY_COPY_SKIP_GRAPHIFY:-0}" == "1" ]]; then
	echo "graphify-ensure: skip (GRAPHIFY_HOOK_SKIP/TINY_COPY_SKIP_GRAPHIFY)"
	emit_result
	exit 0
fi

if ! command -v graphify >/dev/null 2>&1; then
	echo "graphify-ensure: skip (graphify not on PATH)"
	emit_result
	exit 0
fi

head_sha="$(git rev-parse HEAD 2>/dev/null || true)"
if [[ -z "$head_sha" ]]; then
	echo "graphify-ensure: skip (no git HEAD)"
	emit_result
	exit 0
fi

stale=0
if [[ "$FORCE" -eq 1 ]]; then
	stale=1
elif [[ ! -f "$GRAPH" ]]; then
	stale=1
elif [[ ! -f "$STAMP" ]]; then
	stale=1
elif [[ "$(tr -d '[:space:]' <"$STAMP" 2>/dev/null || true)" != "$head_sha" ]]; then
	stale=1
fi

if [[ "$stale" -eq 0 ]]; then
	fresh=1
	echo "graphify-ensure: fresh (HEAD ${head_sha:0:12})"
	emit_result
	exit 0
fi

mkdir -p graphify-out

# Soft-fail wrapper: upstream graphifyy rebuild can raise TypeError
# ('>' not supported between instances of 'Graph' and 'float') and similar.
# Capture output; never propagate non-zero to git hooks.
run_rebuild() {
	local cmd=("$@")
	local out rc
	set +e
	out="$("${cmd[@]}" 2>&1)"
	rc=$?
	set -e
	printf '%s\n' "$out"
	if [[ "$rc" -ne 0 ]]; then
		softFailed=1
		echo "graphify-ensure: warn — rebuild failed (exit $rc); leaving stamp untouched; soft-exit 0" >&2
		# Surface the first TypeError/Rebuild-failed line if present (Activity Log).
		printf '%s\n' "$out" | grep -E "Rebuild failed|TypeError|tree_sitter_sql|not supported between" >&2 || true
		return 0
	fi
	# graphify update can print failure while still exiting 0; treat as soft fail.
	if printf '%s\n' "$out" | grep -Eq "Rebuild failed|Nothing to update or rebuild failed"; then
		softFailed=1
		echo "graphify-ensure: warn — rebuild reported failure; leaving stamp untouched; soft-exit 0" >&2
		return 0
	fi
	printf '%s\n' "$head_sha" >"$STAMP"
	rebuilt=1
	fresh=1
	echo "graphify-ensure: ok (stamped ${head_sha:0:12})"
	return 0
}

if [[ ! -f "$GRAPH" ]]; then
	echo "graphify-ensure: missing graph — extract . --code-only"
	run_rebuild graphify extract . --code-only
else
	echo "graphify-ensure: stale vs HEAD ${head_sha:0:12} — update ."
	run_rebuild graphify update .
fi

emit_result
