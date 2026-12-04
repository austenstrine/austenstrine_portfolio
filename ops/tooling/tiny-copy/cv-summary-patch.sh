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
LINT_CMD=(npm run lint -w apps/web)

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

Git (portfolio):
  Starts on clean local development. Commits on a local feature branch only,
  then merges that tip into development (ff-only) and pushes origin/development.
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
trap 'rm -f "$BACKUP" "$PATCHED" "$META"' EXIT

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

if [[ -z "$FEATURE_SLUG" ]]; then
	FEATURE_SLUG="tiny-copy-$(date -u +%Y%m%d%H%M%S)"
fi
# slug: lowercase kebab
FEATURE_SLUG=$(printf '%s' "$FEATURE_SLUG" | tr '[:upper:]' '[:lower:]' | sed 's/[^a-z0-9-]/-/g; s/--*/-/g; s/^-//; s/-$//' )
[[ -n "$FEATURE_SLUG" ]] || die3 "empty feature slug"
FEATURE_BRANCH="feature/${USER_SEG}/${INTEGRATION}/${FEATURE_SLUG}"
[[ "$FEATURE_BRANCH" != "$INTEGRATION" && "$FEATURE_BRANCH" != master ]] || die3 "refused feature branch name: $FEATURE_BRANCH"

# Commit on feature branch only (never on development/master).
git checkout -b "$FEATURE_BRANCH"

cleanup_feature_on_fail() {
	# Best-effort: restore file, return to development, drop orphan feature branch.
	restore_file || true
	git reset -q HEAD -- "$FILE_REL" 2>/dev/null || true
	git checkout -q "$INTEGRATION" 2>/dev/null || true
	git branch -D "$FEATURE_BRANCH" 2>/dev/null || true
}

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
git push origin "$INTEGRATION"
# Keep GitKraken history tidy: drop the short-lived local feature tip (commit remains on development).
git branch -d "$FEATURE_BRANCH" >/dev/null

echo "sha=$SHA"
echo "file=$FILE_REL"
echo "feature_branch=$FEATURE_BRANCH"
echo "branch=$INTEGRATION"
echo "eol=${EOL}"
echo "lint_wall_sec=${LINT_SEC}"
print_wall
