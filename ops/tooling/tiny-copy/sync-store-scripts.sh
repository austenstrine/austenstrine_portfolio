#!/usr/bin/env bash
# Host-only --check for tiny-copy helpers.
# Store layout: …/<store-id>/files/scripts/ (Raider) or /cursor/stores/<id>/…
# Repo mirror:  ops/tooling/tiny-copy/ (preferred on Raider once committed)
set -euo pipefail

HERE=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
STORE_ID="${TINY_COPY_STORE_ID:-bc-70187aca-1131-4491-acb5-3330346280f4}"
HOST_STORE_SCRIPTS="${HOME}/.local/state/cursor/agent-stores/cursor_agent_stores/${STORE_ID}/files/scripts"
REQUIRED=(tiny-copy-apply.sh tiny-copy-verify.sh cv-summary-patch.sh sync-store-scripts.sh tiny-copy-locate.sh)
MODE=sync
[[ "${1:-}" == "--check" ]] && MODE=check

die(){ echo "sync-store-scripts: FAIL: $*" >&2; exit 1; }

# Detect layout: store files/scripts vs repo ops/tooling/tiny-copy
LAYOUT=repo
STORE_ROOT=""
TOP=""
FILES=""
if [[ "$(basename "$HERE")" == "scripts" && "$(basename "$(dirname "$HERE")")" == "files" ]]; then
  LAYOUT=store
  STORE_ROOT=$(cd "$HERE/../.." && pwd)
  TOP="$STORE_ROOT/scripts"
  FILES="$STORE_ROOT/files/scripts"
elif [[ "$(basename "$HERE")" == "scripts" ]]; then
  LAYOUT=store-top
  STORE_ROOT=$(cd "$HERE/.." && pwd)
  TOP="$STORE_ROOT/scripts"
  FILES="$STORE_ROOT/files/scripts"
else
  # repo mirror (ops/tooling/tiny-copy) or unknown sibling dir
  LAYOUT=repo
  FILES="$HERE"
fi

HOST_ONLY=0
if [[ "$LAYOUT" == "store" || "$LAYOUT" == "store-top" ]]; then
  [[ ! -d "$TOP" && -d "$FILES" ]] && HOST_ONLY=1
fi

if [[ "$MODE" == "check" ]]; then
  [[ -f "$FILES/tiny-copy-apply.sh" ]] || die "CRITICAL: $FILES/tiny-copy-apply.sh missing"
  for name in "${REQUIRED[@]}"; do
    [[ -f "$FILES/$name" ]] || die "missing: $FILES/$name"
    if [[ "$LAYOUT" == "repo" ]]; then
      # Also require host Project store when present (secondary)
      if [[ -d "$HOST_STORE_SCRIPTS" ]]; then
        [[ -f "$HOST_STORE_SCRIPTS/$name" ]] || die "store missing: $HOST_STORE_SCRIPTS/$name"
      fi
    elif [[ "$HOST_ONLY" -eq 0 ]]; then
      [[ -f "$TOP/$name" ]] || die "cloud convenience missing: $TOP/$name"
      sa=$(sha256sum "$TOP/$name" | awk '{print $1}')
      sb=$(sha256sum "$FILES/$name" | awk '{print $1}')
      [[ "$sa" == "$sb" ]] || die "diverge $name"
    fi
    echo "sync-store-scripts: CHECK ok $name"
  done
  echo "sync-store-scripts: CHECK PASS layout=$LAYOUT files=$FILES host_only=$HOST_ONLY"
  exit 0
fi

die "full sync mode: on Raider host_only, only --check is required after helpers exist"
