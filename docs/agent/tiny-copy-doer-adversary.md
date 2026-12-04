# Tiny copy / doer + adversary

Keep in sync with Place et Marque `workflows/tiny-copy-edit.md` and the helpers under `ops/tooling/tiny-copy/`.

## When this path applies

All of: ≤ ~2 sentences **or** exact class/token swap; known file (`--file`); exact unique old string; no layout/CSS/design judgment.

Otherwise use a normal doer agent.

## Protocol (exact drop-ins)

- **Prefer repo scripts on Raider:** `bash ops/tooling/tiny-copy/tiny-copy-apply.sh` (always `bash`, never `./script` — store mounts often lack `+x`).
- **Store secondary:** Project store `files/scripts/` (`…/bc-70187aca-1131-4491-acb5-3330346280f4/files/scripts/`). Never `/cursor/stores/self`.
- Locate: `bash ops/tooling/tiny-copy/tiny-copy-locate.sh` (repo first, then store).
- **One command:** `bash ops/tooling/tiny-copy/tiny-copy-apply.sh --repo … --file … --old … --new …` (or the store path when repo helpers missing).
- **Local-first / same_vm-local** default: run on Austen’s Raider preview checkout (`~/Development/austenstrine_portfolio`) so tip is usable without a pull.
- **Do not** `CreateAgent` a new doer, adversary, **or sync worker** for unambiguous drop-ins — boot/hops dominate the budget (hero ring 2026-12-03).
- Paste-only: `--new` is user text verbatim (JSX-escape if the file uses `&apos;`). Doer and adversary must not rewrite.
- Fail-closed verify required (lint evidence + exact diff + EOL). Re-read/`rg`-only is not verify.
- Preserve EOL (CRLF stays CRLF). LF rewrite of a CRLF file → adversary REJECT.
- Portfolio git (**single path — scripts own it**): `bash ops/tooling/tiny-copy/tiny-copy-apply.sh` → `cv-summary-patch.sh` under flock: ensure `origin/development`, delete leftover same-slug feature branch, `GRAPHIFY_HOOK_SKIP=1` during checkout/merge, commit on `feature/<user>/development/<slug>`, ff-merge + push `development`. Never hand-roll `git commit`/`push` for exact drop-ins. Never commit on `development`/`master`.
- Pass a **stable `--slug`** when retrying the same edit so leftover-branch cleanup works (default UTC slug is unique each run).
- Verify accepts **NEW⊃OLD** (e.g. `asgreen` → `asgreen-light`): exact `base.old→new == tip` is the gate.
- Budget: ≤ **30s** wall user message → pushed SHA + adversary ACCEPT (+ usable local tip when relevant).

## Do not

- `./bin/agent-cli orient`, repo tour, or worktree theater for this class of edit.
- Spawn more agents (including “just sync the host”) to “finish” after the wall is blown — record why instead.
- Depend on Cloud→Raider store sync for new script files — use `ops/tooling/tiny-copy/` from git.
- Depend on executable bits on Project store scripts.
- Bypass the tip lock / ensure / leftover-branch cleanup by calling raw `git push origin development` beside the scripts.
- Let host-checkout “use a worktree” override local-first preview tip for tiny-copy — apply on `~/Development/austenstrine_portfolio` (or `--sync-checkout` after).
