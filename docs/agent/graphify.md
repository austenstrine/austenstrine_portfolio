# Graphify

Keep in sync with `.cursor/rules/graphify.mdc`.

Local graph: `graphify-out/` (OSS CLI `graphify` / package `graphifyy`; optional MCP `graphify-mcp`).

**Hard rule:** `graphify query|path|explain` (or MCP) **before** wide Grep/Glob. Grep only after graph insufficient.

**Orientation:** project `sessionStart` hook runs `install-graphify-hooks` + `graphify-ensure` (also `./bin/agent-cli orient`). Prefer Graphify query|path|explain before wide Grep.

## Commands

- `graphify query "<question>"` — scoped subgraph
- `graphify path "<A>" "<B>"` — dependency path between symbols/files
- `graphify explain "<concept>"` — node + neighbors

## Keep graph current (cheap)

Prefer incremental ensure — **not** a full rebuild every time:

| Path | What |
|------|------|
| `./bin/agent-cli graphify` | `ops/tooling/graphify-ensure.sh` — skip when `graphify-out/.agent_graphify_head` == `git HEAD`; else `graphify update .` (or `extract . --code-only` if missing) |
| `./bin/agent-cli orient` | Agent-start: auto-runs `install-graphify-hooks.sh --quiet` then ensure (fail-open if CLI missing) |
| `npm prepare` | Same install on `npm install` / land |
| `ops/tooling/git-hooks/post-merge` + `post-checkout` | After merge/checkout. Install links `.git/hooks` **and**, when Cursor `core.hooksPath` → agent-hooks, adds `post-*` → `.dispatcher` (stock overlay only has commit-msg/prepare-commit-msg; without those entries post-* never runs). Proof marker: `graphify-out/.agent_graphify_last_hook`. **Skip:** `GRAPHIFY_HOOK_SKIP=1` or `TINY_COPY_SKIP_GRAPHIFY=1` (tiny-copy lands set both — text edits must not pay graph rebuild) |

Stamp is vs **git HEAD** (SHA), not file mtime — `graphify update` does not always bump `graph.json` mtime. AST-only; no API key. `graphify-out/` stays **gitignored**, but must **not** be in `.cursorignore` — Cursor sandbox needs read/write there for ensure/query (see `docs/agent/graphify-agent-usability.md` if friction returns).

**Soft-fail:** `graphify-ensure.sh` exits **0** on rebuild errors (upstream `graphifyy` TypeError / `Rebuild failed`, missing `tree_sitter_sql` warnings alone are non-fatal). Leaves stamp untouched so the next ensure retries. Git post-merge/post-checkout never fail the merge. Agents: prefer `./bin/agent-cli graphify --json` and check `usable` / `graphPresent` before `query` — soft-exit 0 is not a healthy graph.

CLI install (host): `uv tool install 'graphifyy[sql]' --force` (or upgrade) — silences SQL extractor warn; does not replace the soft-fail wrapper.

Manual: `ops/tooling/install-graphify-hooks.sh`.

## Skip Graphify when

1. `graphify-out/graph.json` missing and cannot rebuild (`graphify` not on PATH — common on cloud VMs)
2. Already oriented via Graphify; need specific line edits/debug
3. Non-structural (exact string, one known file, env value)

Local MCP: `.cursor/mcp.json` → `graphify-mcp` against `graphify-out/graph.json`. Hosted `api.graphify.com` optional.

Also: Place et Marque `workflows/graphify.md`.
