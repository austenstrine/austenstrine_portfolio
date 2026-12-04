# Tiny copy / doer + adversary

Keep in sync with Place et Marque `workflows/tiny-copy-edit.md` and Project `scripts/tiny-copy-apply.sh` / `cv-summary-patch.sh` / `tiny-copy-verify.sh`.

## When this path applies

All of: ≤ ~2 sentences **or** exact class/token swap; known file (`--file`); exact unique old string; no layout/CSS/design judgment.

Otherwise use a normal doer agent.

## Protocol (exact drop-ins)

- **One command:** `bash "$STORE/scripts/tiny-copy-apply.sh" --repo … --file … --old … --new …` (store mounts often lack `+x` — always `bash`, never `./script`).
- **Local-first / same_vm-local** default: run on Austen’s Raider preview checkout (`~/Development/austenstrine_portfolio`) so tip is usable without a pull.
- **Do not** `CreateAgent` a new doer, adversary, **or sync worker** for unambiguous drop-ins — boot/hops dominate the budget (hero ring 2026-12-03).
- Paste-only: `--new` is user text verbatim (JSX-escape if the file uses `&apos;`). Doer and adversary must not rewrite.
- Fail-closed verify required (lint evidence + exact diff + EOL). Re-read/`rg`-only is not verify.
- Preserve EOL (CRLF stays CRLF). LF rewrite of a CRLF file → adversary REJECT.
- Portfolio git: auto-ensure `development`; commit only on `feature/<user>/development/<slug>`; ff-merge to `development`; never commit on `development`/`master`.
- Budget: ≤ **30s** wall user message → pushed SHA + adversary ACCEPT (+ usable local tip when relevant).

## Do not

- `./bin/agent-cli orient`, repo tour, or worktree theater for this class of edit.
- Spawn more agents (including “just sync the host”) to “finish” after the wall is blown — record why instead.
- Depend on executable bits on Project store scripts.
