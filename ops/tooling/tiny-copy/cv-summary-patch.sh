#!/usr/bin/env bash
# Exact old→new replace in a known text file, fail-closed lint, commit on a feature
# branch, merge into development, push development, print SHA.
# Tiny-copy fast path — no orient. Preserves file EOL (CRLF vs LF). See workflows/tiny-copy-edit.md.
#
# Usage:
#   cv-summary-patch.sh --old '…' --new '…' [--file REL] [--dry-run] [--repo DIR]
#   cv-summary-patch.sh --help
set -euo pipefail

PATH_START=$(date +%s.%N)

OLD=""
NEW=""
DRY_RUN=0
REPO=""
FILE_REL="apps/web/src/app/cv/CvDocument.tsx"
MSG=""
INTEGRATION="development"
USER_SEG="${TINY_COPY_USER:-als}"
FEATURE_SLUG=""
FEATURE_BRANCH=""
ENSURE_DEVELOPMENT=1
LINT_CMD=(npm run lint -w apps/web)
# Shared lock so concurrent tiny-copy / peer lands serialize tip push (avoid non-ff race).
TIP_LOCK_FILE="${TINY_COPY_TIP_LOCK:-${XDG_RUNTIME_DIR:-/tmp}/portfolio-development-tip.lock}"
TIP_LOCK_FD=9
TIP_LOCK_HELD=0
LOCK_WAIT_SEC="0.000"
ENSURE_SEC=""

release_tip_lock() {
	if [[ "${TIP_LOCK_HELD:-0}" -eq 1 ]]; then
		flock -u "${TIP_LOCK_FD:-9}" 2>/dev/null || true
		TIP_LOCK_HELD=0
	fi
}

usage() {
	sed -n '2,14p' "$0" | sed 's/^# \{0,1\}//'
	cat <<'EOF'

Required:
  --old TEXT     Exact substring to replace (must occur once)
  --new TEXT     Replacement substring (user paste / drop-in; do not rewrite)

Optional:
  --dry-run      Apply in working tree, run fail-closed lint, show diff, restore; no commit/push
  --repo DIR     Portfolio checkout (default: $PORTFOLIO_REPO or cwd / common path)
  --file REL     Path relative to repo (default: apps/web/src/app/cv/CvDocument.tsx).
                 Pass explicitly for non-CV drop-ins (e.g. DemoIntro.tsx) — wrong default costs wall.
  --message MSG  Commit message (default: tiny copy edit)
  --user SEG     Feature-branch user segment (default: als or $TINY_COPY_USER)
  --slug NAME    Feature name segment (default: tiny-copy-<utc>)
                 Branch: feature/<user>/development/<slug>
  --no-ensure-development
                 Skip fetch + ff of origin/development before cutting the feature branch
                 (default: ensure tip under flock so peers rarely race)

Git (portfolio):
  Starts on clean local development. Under flock: ensure tip, drop leftover
  same-name feature branch, commit on feature only, ff-merge development, push.
  Sets GRAPHIFY_HOOK_SKIP=1 during checkouts/merge so post-checkout/post-merge
  do not rebuild graphify (tiny-copy text edits do not need a fresh graph).
  Refuses to commit directly on development or master.

EOL:
  Reads/writes with newline='' so CRLF files stay CRLF (and LF stay LF).
  A prior bug used text-mode open() which rewrote DemoIntro to LF and forced a follow-up fix + REJECT.

Verify (required, fail-closed):
  Always runs `npm run lint -w apps/web` after the edit and before commit/push.
  Lint failure restores the file and exits 4. Wall clock for the path includes lint.
  There is no --skip-lint. Grep/re-read alone is not verify.

Exit codes:
  0  ok (dry-run restored, or pushed)
  1  usage / validation error
  2  old string missing or not unique
  3  git preconditions failed
  4  lint failed (fail-closed; file restored)
  5  EOL would change / EOL-only staged diff (refuse)
EOF
}

die() {
	echo "cv-summary-patch: $*" >&2
	exit 1
}

die2() {
	echo "cv-summary-patch: $*" >&2
	exit 2
}

die3() {
	echo "cv-summary-patch: $*" >&2
	exit 3
}

die4() {
	echo "cv-summary-patch: $*" >&2
	exit 4
}

die5() {
	echo "cv-summary-patch: $*" >&2
	exit 5
}

print_wall() {
	local end
	end=$(date +%s.%N)
	python3 -c "print(f'wall_sec={float(\"$end\")-float(\"$PATH_START\"):.3f}')"
}

while [[ $# -gt 0 ]]; do
	case "$1" in
		--old)
			[[ $# -ge 2 ]] || die "--old needs a value"
			OLD=$2
			shift 2
			;;
		--new)
			[[ $# -ge 2 ]] || die "--new needs a value"
			NEW=$2
			shift 2
			;;
		--dry-run)
			DRY_RUN=1
			shift
			;;
		--repo)
			[[ $# -ge 2 ]] || die "--repo needs a value"
			REPO=$2
			shift 2
			;;
		--file)
			[[ $# -ge 2 ]] || die "--file needs a value"
			FILE_REL=$2
			shift 2
			;;
		--message)
			[[ $# -ge 2 ]] || die "--message needs a value"
			MSG=$2
			shift 2
			;;
		--user)
			[[ $# -ge 2 ]] || die "--user needs a value"
			USER_SEG=$2
			shift 2
			;;
		--slug)
			[[ $# -ge 2 ]] || die "--slug needs a value"
			FEATURE_SLUG=$2
			shift 2
			;;
		--no-ensure-development)
			ENSURE_DEVELOPMENT=0
			shift
			;;
		--branch)
			die "refused: --branch removed — portfolio commits go on feature/<user>/development/<slug>, then merge to development"
			;;
		--skip-lint)
			die "refused: --skip-lint is not allowed (fail-closed verify required)"
			;;
		-h|--help)
			usage
			exit 0
			;;
		*)
			die "unknown arg: $1 (see --help)"
			;;
	esac
done

[[ -n "$OLD" ]] || die "missing --old"
[[ -n "$NEW" ]] || die "missing --new"
[[ "$OLD" != "$NEW" ]] || die "--old and --new are identical (no-op refused; use a real edit)"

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
FILE="$REPO/$FILE_REL"
[[ -f "$FILE" ]] || die "missing file: $FILE"

BACKUP=$(mktemp)
PATCHED=$(mktemp)
META=$(mktemp)
restore_file() {
	cp "$BACKUP" "$FILE"
}
trap 'rm -f "$BACKUP" "$PATCHED" "$META"; release_tip_lock 2>/dev/null || true' EXIT

cp "$FILE" "$BACKUP"

set +e
OLD="$OLD" NEW="$NEW" FILE="$FILE" OUT="$PATCHED" META="$META" python3 - <<'PY'
import os
import sys

path = os.environ["FILE"]
old = os.environ["OLD"]
new = os.environ["NEW"]
out = os.environ["OUT"]
meta = os.environ["META"]

def eol_kind(b: bytes) -> str:
	crlf = b.count(b"\r\n")
	bare = 0
	i = 0
	while True:
		j = b.find(b"\n", i)
		if j < 0:
			break
		if j == 0 or b[j - 1] != 0x0D:
			bare += 1
		i = j + 1
	if crlf and bare:
		return "mixed"
	if crlf:
		return "crlf"
	return "lf"

raw_before = open(path, "rb").read()
# newline='' keeps \r in the string so CRLF files are not rewritten to LF.
with open(path, "r", encoding="utf-8", newline="") as f:
	data = f.read()

count = data.count(old)
if count != 1:
	open(meta, "w", encoding="utf-8").write(f"count={count}\neol={eol_kind(raw_before)}\n")
	sys.exit(2)

patched = data.replace(old, new, 1)
with open(out, "w", encoding="utf-8", newline="") as f:
	f.write(patched)
raw_after = open(out, "rb").read()

before = eol_kind(raw_before)
after = eol_kind(raw_after)
open(meta, "w", encoding="utf-8").write(f"count=1\neol={before}\n")
if before != after:
	sys.stderr.write(f"cv-summary-patch: EOL would change {before}→{after}; refuse\n")
	sys.exit(5)
PY
PY_EC=$?
set -e

EOL=$(sed -n 's/^eol=//p' "$META" | head -1)
COUNT=$(sed -n 's/^count=//p' "$META" | head -1)
COUNT=${COUNT:-0}

if [[ "$PY_EC" -eq 2 ]]; then
	if [[ "$COUNT" -eq 0 ]]; then
		die2 "old string not found in $FILE_REL (pass --file if not the CV default)"
	fi
	die2 "old string occurs $COUNT times in $FILE_REL (need exactly 1)"
fi
if [[ "$PY_EC" -eq 5 ]]; then
	die5 "EOL change refused; file untouched"
fi
if [[ "$PY_EC" -ne 0 ]]; then
	die "replace failed (python exit $PY_EC)"
fi

cd "$REPO"

if [[ "$DRY_RUN" -eq 0 ]]; then
	git rev-parse --is-inside-work-tree >/dev/null 2>&1 || die3 "not a git repo: $REPO"
	cur=$(git branch --show-current)
	[[ "$cur" == "$INTEGRATION" ]] || die3 "on branch '$cur' (need '$INTEGRATION' tip to cut a feature branch)"
	# Only block on tracked dirty paths (ignore untracked ?? junk).
	mapfile -t dirty < <(git status --porcelain -uno | sed 's/^...//')
	for p in "${dirty[@]:-}"; do
		[[ -z "$p" ]] && continue
		base=${p%% -> *}
		base=${base##* }
		[[ "$base" == "$FILE_REL" ]] || die3 "dirty tree has unrelated path: $p"
	done

	if [[ -z "$FEATURE_SLUG" ]]; then
		FEATURE_SLUG="tiny-copy-$(date -u +%Y%m%d%H%M%S)"
	fi
	FEATURE_SLUG=$(printf '%s' "$FEATURE_SLUG" | tr '[:upper:]' '[:lower:]' | sed 's/[^a-z0-9-]/-/g; s/--*/-/g; s/^-//; s/-$//' )
	[[ -n "$FEATURE_SLUG" ]] || die3 "empty feature slug"
	FEATURE_BRANCH="feature/${USER_SEG}/${INTEGRATION}/${FEATURE_SLUG}"
	[[ "$FEATURE_BRANCH" != "$INTEGRATION" && "$FEATURE_BRANCH" != master ]] || die3 "refused feature branch name: $FEATURE_BRANCH"

	# Tip lock + ensure BEFORE applying the patch so ff cannot collide with a dirty FILE.
	mkdir -p "$(dirname "$TIP_LOCK_FILE")" 2>/dev/null || true
	exec 9>"$TIP_LOCK_FILE"
	TIP_LOCK_FD=9
	LOCK_START=$(date +%s.%N)
	if ! flock -w "${TINY_COPY_TIP_LOCK_WAIT:-90}" 9; then
		die3 "could not acquire development tip lock within ${TINY_COPY_TIP_LOCK_WAIT:-90}s ($TIP_LOCK_FILE) — another land in progress?"
	fi
	TIP_LOCK_HELD=1
	LOCK_END=$(date +%s.%N)
	LOCK_WAIT_SEC=$(python3 -c "print(f'{float(\"$LOCK_END\")-float(\"$LOCK_START\"):.3f}')")
	echo "tip_lock=acquired wait_sec=${LOCK_WAIT_SEC} path=${TIP_LOCK_FILE}" >&2

	export GRAPHIFY_HOOK_SKIP=1
	export TINY_COPY_SKIP_GRAPHIFY=1
	echo "graphify_hook_skip=1" >&2

	if [[ "$ENSURE_DEVELOPMENT" -eq 1 ]]; then
		echo "ensure: fetch + ff origin/${INTEGRATION}" >&2
		ENSURE_START=$(date +%s.%N)
		git fetch origin "$INTEGRATION" || {
			release_tip_lock
			die3 "git fetch origin ${INTEGRATION} failed"
		}
		if ! git merge-base --is-ancestor "origin/${INTEGRATION}" HEAD; then
			if ! git merge-base --is-ancestor HEAD "origin/${INTEGRATION}"; then
				release_tip_lock
				die3 "local ${INTEGRATION} diverged from origin/${INTEGRATION}; clean tip then re-run"
			fi
			git merge --ff-only "origin/${INTEGRATION}" || {
				release_tip_lock
				die3 "ff-only merge origin/${INTEGRATION} failed"
			}
		fi
		ENSURE_END=$(date +%s.%N)
		ENSURE_SEC=$(python3 -c "print(f'{float(\"$ENSURE_END\")-float(\"$ENSURE_START\"):.3f}')")
		echo "ensure_development_sec=${ENSURE_SEC}" >&2
	else
		echo "ensure: skipped (--no-ensure-development)" >&2
	fi

	if git show-ref --verify --quiet "refs/heads/${FEATURE_BRANCH}"; then
		echo "cv-summary-patch: deleting leftover local feature branch ${FEATURE_BRANCH}" >&2
		git branch -D "$FEATURE_BRANCH" >/dev/null
		echo "leftover_feature_branch=deleted" >&2
	fi
fi

cp "$PATCHED" "$FILE"

echo "verify: npm run lint -w apps/web (fail-closed)" >&2
echo "eol=${EOL}" >&2
LINT_START=$(date +%s.%N)
set +e
"${LINT_CMD[@]}"
LINT_EC=$?
set -e
LINT_END=$(date +%s.%N)
LINT_SEC=$(python3 -c "print(f'{float(\"$LINT_END\")-float(\"$LINT_START\"):.3f}')")
echo "verify: lint_wall_sec=${LINT_SEC} exit=${LINT_EC}" >&2

if [[ "$LINT_EC" -ne 0 ]]; then
	restore_file
	release_tip_lock
	die4 "lint failed (restored $FILE_REL); refuse commit/push"
fi

if [[ "$DRY_RUN" -eq 1 ]]; then
	echo "dry-run: match ok (1 hit) in $FILE_REL"
	git --no-pager diff --no-index -- "$BACKUP" "$PATCHED" || true
	restore_file
	echo "dry-run: lint passed; working tree restored; no commit, no push"
	echo "eol=${EOL}"
	echo "lint_wall_sec=${LINT_SEC}"
	print_wall
	exit 0
fi

cleanup_feature_on_fail() {
	restore_file || true
	git reset -q HEAD -- "$FILE_REL" 2>/dev/null || true
	export GRAPHIFY_HOOK_SKIP=1 TINY_COPY_SKIP_GRAPHIFY=1
	git checkout -q "$INTEGRATION" 2>/dev/null || true
	git branch -D "$FEATURE_BRANCH" 2>/dev/null || true
	release_tip_lock
}

# Commit on feature branch only (never on development/master).
git checkout -b "$FEATURE_BRANCH"

git add -- "$FILE_REL"
if git diff --cached --quiet; then
	cleanup_feature_on_fail
	die3 "no staged change after replace (unexpected)"
fi

# Fail closed if staged diff is EOL-only noise (should be impossible after preserve).
if git diff --cached -w --ignore-cr-at-eol --quiet; then
	cleanup_feature_on_fail
	die5 "staged diff is EOL-only after replace; refuse (EOL preserve regress)"
fi

if [[ -z "$MSG" ]]; then
	MSG="tiny copy edit"
fi

git commit -m "$MSG"
SHA=$(git rev-parse HEAD)

# Land on development without committing on it directly.
git checkout "$INTEGRATION"
git merge --ff-only "$FEATURE_BRANCH"
# One non-ff retry under the same lock (peer may have pushed between ensure and push).
set +e
PUSH_OUT=$(git push origin "$INTEGRATION" 2>&1)
PUSH_EC=$?
set -e
if [[ "$PUSH_EC" -ne 0 ]]; then
	echo "$PUSH_OUT" >&2
	if printf '%s' "$PUSH_OUT" | grep -qiE 'non-fast-forward|fetch first|\[rejected\]'; then
		echo "cv-summary-patch: push rejected — re-fetch + rebase feature under tip lock" >&2
		git fetch origin "$INTEGRATION" || {
			cleanup_feature_on_fail
			die3 "re-fetch after rejected push failed"
		}
		git checkout "$FEATURE_BRANCH"
		git rebase "origin/${INTEGRATION}" || {
			git rebase --abort 2>/dev/null || true
			cleanup_feature_on_fail
			die3 "rebase onto origin/${INTEGRATION} failed"
		}
		SHA=$(git rev-parse HEAD)
		git checkout "$INTEGRATION"
		git merge --ff-only "$FEATURE_BRANCH"
		git push origin "$INTEGRATION" || {
			cleanup_feature_on_fail
			die3 "push origin/${INTEGRATION} failed after rebase"
		}
	else
		cleanup_feature_on_fail
		die3 "push origin/${INTEGRATION} failed"
	fi
fi
# Keep GitKraken history tidy: drop the short-lived local feature tip (commit remains on development).
git branch -d "$FEATURE_BRANCH" >/dev/null
release_tip_lock

echo "sha=$SHA"
echo "file=$FILE_REL"
echo "feature_branch=$FEATURE_BRANCH"
echo "branch=$INTEGRATION"
echo "eol=${EOL}"
echo "lint_wall_sec=${LINT_SEC}"
echo "tip_lock_wait_sec=${LOCK_WAIT_SEC}"
[[ -n "$ENSURE_SEC" ]] && echo "ensure_development_sec=${ENSURE_SEC}"
echo "graphify_hook_skip=1"
print_wall
