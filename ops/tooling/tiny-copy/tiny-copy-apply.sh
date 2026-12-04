#!/usr/bin/env bash
# One-shot tiny-copy: ensure development → patch → verify → optional same-machine sync.
# No CreateAgent. No orient. Always invoke with bash (Project store scripts often mode 666).
# Workflow: workflows/tiny-copy-edit.md
#
# Usage:
#   bash tiny-copy-apply.sh --file REL --old '…' --new '…' [--repo DIR] [--message MSG] [--dry-run]
#                            [--sync-checkout DIR] [--no-ensure-development]
set -euo pipefail

PATH_START=$(date +%s.%N)
HERE=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
PATCH="$HERE/cv-summary-patch.sh"
VERIFY="$HERE/tiny-copy-verify.sh"

OLD=""
NEW=""
REPO=""
FILE_REL=""
MSG=""
DRY_RUN=0
SYNC_CHECKOUT="${TINY_COPY_SYNC_CHECKOUT:-}"
ENSURE_ARGS=()
EXTRA_PATCH=()

die() {
	echo "tiny-copy-apply: $*" >&2
	exit 1
}

usage() {
	sed -n '2,8p' "$0" | sed 's/^# \{0,1\}//'
	cat <<'EOF'

Required:
  --file REL   Path relative to repo (always pass; CV default is easy to miss)
  --old TEXT   Exact unique substring
  --new TEXT   Replacement (paste-only)

Optional:
  --repo DIR              Portfolio checkout (prefer Austen’s preview tip on Raider)
  --message MSG           Commit message
  --dry-run               Patch lint only; restore; no commit/push/verify SHA
  --sync-checkout DIR     After push, ff-pull this same-machine checkout if it differs from --repo
                          (also: $TINY_COPY_SYNC_CHECKOUT). Never spawn an agent for sync.
  --no-ensure-development Forwarded to patch script
  --user / --slug         Forwarded to patch script

Local-first:
  Run this on the checkout Austen previews (~/Development/austenstrine_portfolio on Raider).
  Cloud land + CreateAgent sync worker is forbidden — that blew ~1m on the hero ring swap.

Exit: patch/verify codes; prints e2e_accept_sec= on success.
EOF
}

while [[ $# -gt 0 ]]; do
	case "$1" in
		--old) OLD=$2; shift 2 ;;
		--new) NEW=$2; shift 2 ;;
		--file) FILE_REL=$2; shift 2 ;;
		--repo) REPO=$2; shift 2 ;;
		--message) MSG=$2; shift 2 ;;
		--dry-run) DRY_RUN=1; shift ;;
		--sync-checkout) SYNC_CHECKOUT=$2; shift 2 ;;
		--no-ensure-development) ENSURE_ARGS+=(--no-ensure-development); shift ;;
		--user|--slug)
			EXTRA_PATCH+=("$1" "$2"); shift 2 ;;
		-h|--help) usage; exit 0 ;;
		*) die "unknown arg: $1 (see --help)" ;;
	esac
done

[[ -n "$OLD" && -n "$NEW" && -n "$FILE_REL" ]] || die "need --file --old --new"
[[ -f "$PATCH" && -f "$VERIFY" ]] || die "missing sibling scripts under $HERE"

if [[ -z "$REPO" ]]; then
	if [[ -n "${PORTFOLIO_REPO:-}" ]]; then
		REPO=$PORTFOLIO_REPO
	elif [[ -f apps/web/src/app/cv/CvDocument.tsx ]]; then
		REPO=$PWD
	elif [[ -f "$HOME/Development/austenstrine_portfolio/apps/web/src/app/cv/CvDocument.tsx" ]]; then
		REPO=$HOME/Development/austenstrine_portfolio
	else
		die "cannot find portfolio repo (pass --repo or set PORTFOLIO_REPO)"
	fi
fi
REPO=$(cd "$REPO" && pwd)

PATCH_ARGS=(--repo "$REPO" --file "$FILE_REL" --old "$OLD" --new "$NEW")
[[ -n "$MSG" ]] && PATCH_ARGS+=(--message "$MSG")
[[ ${#ENSURE_ARGS[@]} -gt 0 ]] && PATCH_ARGS+=("${ENSURE_ARGS[@]}")
[[ ${#EXTRA_PATCH[@]} -gt 0 ]] && PATCH_ARGS+=("${EXTRA_PATCH[@]}")
[[ "$DRY_RUN" -eq 1 ]] && PATCH_ARGS+=(--dry-run)

echo "tiny-copy-apply: bash $PATCH (store scripts often lack +x)" >&2
PATCH_OUT=$(mktemp)
PATCH_ERR=$(mktemp)
trap 'rm -f "$PATCH_OUT" "$PATCH_ERR"' EXIT
set +e
bash "$PATCH" "${PATCH_ARGS[@]}" >"$PATCH_OUT" 2>"$PATCH_ERR"
PATCH_EC=$?
set -e
cat "$PATCH_ERR" >&2
cat "$PATCH_OUT"
[[ "$PATCH_EC" -eq 0 ]] || exit "$PATCH_EC"

if [[ "$DRY_RUN" -eq 1 ]]; then
	WALL=$(python3 -c "import time; print(f'{time.time()-float(\"$PATH_START\"):.3f}')")
	echo "decision=DRY_RUN"
	echo "e2e_accept_sec=$WALL"
	echo "host_sync=skipped (dry-run)"
	exit 0
fi

SHA=$(sed -n 's/^sha=//p' "$PATCH_OUT" | head -1)
LINT_WALL=$(sed -n 's/^lint_wall_sec=//p' "$PATCH_OUT" | head -1)
[[ -n "$SHA" && -n "$LINT_WALL" ]] || die "patch output missing sha= or lint_wall_sec="

echo "tiny-copy-apply: bash $VERIFY" >&2
set +e
VERIFY_OUT=$(bash "$VERIFY" \
	--repo "$REPO" \
	--sha "$SHA" \
	--file "$FILE_REL" \
	--old "$OLD" \
	--new "$NEW" \
	--lint-wall "$LINT_WALL")
VERIFY_EC=$?
set -e
printf '%s\n' "$VERIFY_OUT"
[[ "$VERIFY_EC" -eq 0 ]] || exit "$VERIFY_EC"

SYNC_STATUS="skipped"
SYNC_SEC=""
if [[ -n "$SYNC_CHECKOUT" ]]; then
	SYNC_ABS=$(cd "$SYNC_CHECKOUT" 2>/dev/null && pwd || true)
	if [[ -z "$SYNC_ABS" ]]; then
		SYNC_STATUS="missing_path"
		echo "host_sync=SKIPPED reason=missing_path path=$SYNC_CHECKOUT" >&2
		echo "host_sync_hint: git -C ~/Development/austenstrine_portfolio pull --ff-only origin development" >&2
	elif [[ "$SYNC_ABS" == "$REPO" ]]; then
		SYNC_STATUS="same_as_repo"
		echo "host_sync=OK reason=patched_preview_checkout path=$SYNC_ABS" >&2
	else
		S0=$(date +%s.%N)
		set +e
		(
			cd "$SYNC_ABS" || exit 9
			cur=$(git branch --show-current)
			[[ "$cur" == development ]] || { echo "host_sync: not on development ($cur)" >&2; exit 9; }
			mapfile -t dirty < <(git status --porcelain -uno)
			[[ ${#dirty[@]} -eq 0 ]] || { echo "host_sync: dirty tracked tree" >&2; exit 9; }
			git fetch origin development && git pull --ff-only origin development
		)
		SEC=$?
		set -e
		S1=$(date +%s.%N)
		SYNC_SEC=$(python3 -c "print(f'{float(\"$S1\")-float(\"$S0\"):.3f}')")
		if [[ "$SEC" -eq 0 ]]; then
			SYNC_STATUS="ff_pulled"
			echo "host_sync=OK sec=$SYNC_SEC path=$SYNC_ABS" >&2
		else
			SYNC_STATUS="failed"
			echo "host_sync=FAILED sec=$SYNC_SEC path=$SYNC_ABS (no CreateAgent — fix tip or pull manually)" >&2
			echo "host_sync_hint: git -C $SYNC_ABS pull --ff-only origin development" >&2
		fi
	fi
else
	if [[ "$REPO" == "$HOME/Development/austenstrine_portfolio" ]]; then
		SYNC_STATUS="same_as_repo"
		echo "host_sync=OK reason=local_first_preview_checkout" >&2
	else
		SYNC_STATUS="not_requested"
		echo "host_sync=SKIPPED reason=no_sync_checkout (local-first: pass --repo \$HOME/Development/austenstrine_portfolio or --sync-checkout)" >&2
		echo "host_sync_hint: git -C ~/Development/austenstrine_portfolio pull --ff-only origin development" >&2
		echo "host_sync_rule: NEVER CreateAgent a sync worker for tiny-copy" >&2
	fi
fi

WALL=$(python3 -c "import time; print(f'{time.time()-float(\"$PATH_START\"):.3f}')")
echo "decision=ACCEPT"
echo "sha=$SHA"
echo "host_sync=$SYNC_STATUS"
[[ -n "$SYNC_SEC" ]] && echo "host_sync_sec=$SYNC_SEC"
echo "e2e_accept_sec=$WALL"
if python3 -c "import sys; sys.exit(0 if float(\"$WALL\") <= 30.0 else 1)"; then
	echo "budget_30s=PASS"
else
	echo "budget_30s=FAIL"
	echo "tiny-copy-apply: e2e_accept_sec=$WALL exceeded 30s — record cause; do not spawn agents" >&2
fi
