# Graphify agent usability — execute this land

**Audience:** agent doer. Austen does not operate Graphify; this file is the work order.

**Goal:** agents can `./bin/agent-cli graphify` then `graphify query|path|explain` without sandbox/`all` gymnastics and without false “ok” when the graph is missing.

**Branch:** `feature/<user>/development/graphify-agent-usability` (or similar). **Separate commit** from product/skill-tag work. Merge → `development` (no feature PR). Prefer a worktree; leave main checkout clean on `development`.

---

## 1. Unblock Cursor sandbox (highest priority)

**Bug:** `.cursorignore` lists `graphify-out/`. Cursor Shell sandbox then treats that tree as inaccessible / read-only. Agents see:

- `[Errno 30] Read-only file system: .../graphify-out/cache` during extract/update
- `graphify-ensure: warn — rebuild failed ... soft-exit 0`
- `error: graph file not found: .../graphify-out/graph.json` even when the file exists on disk
- Only recovery today: `required_permissions: ["all"]` on every ensure/query

**Keep:** `graphify-out/` in `.gitignore` (generated; do not commit the graph).

**Change:** remove the `graphify-out/` entry from `.cursorignore` (and the short Graphify comment block above it if that is the only line in the section). Do **not** re-add it under another ignore alias.

**Verify:**

1. From a clean Shell call **without** `required_permissions: ["all"]`:
   - `test -f graphify-out/graph.json && echo readable`
   - `./bin/agent-cli graphify` (or `ops/tooling/graphify-ensure.sh --force` if testing rebuild)
   - `graphify query "SKILL_TAGS" --budget 500` (or any known symbol) exits 0 and prints nodes
2. Confirm `.gitignore` still ignores `graphify-out/` (`git check-ignore -v graphify-out/graph.json`).

---

## 2. Honest agent-cli JSON when the graph is unusable

**Bug:** `ops/tooling/graphify-ensure.sh` soft-exits **0** on rebuild failure (correct for git hooks). `./bin/agent-cli graphify --json` then reports `{ "ok": true }` even when `graphify-out/graph.json` is still missing — agents treat ensure as success and immediately fail on `query`.

**Keep:** soft-exit 0 for hook/post-merge path (never paint merges red).

**Change** (pick one coherent design; prefer A+B):

| Piece | Behavior |
|-------|----------|
| A. Ensure stdout / JSON | Always report whether `graph.json` exists after the run: e.g. `graphPresent: true\|false`, `usable: true\|false`, `fresh: true\|false`, `rebuilt: true\|false`, `softFailed: true\|false`. |
| B. `agent-cli graphify --json` | Parse ensure output **and** `test -f graphify-out/graph.json`. Set `ok` / `usable` false when the graph file is absent, even if ensure exit status is 0. Include raw `output` string for humans. |
| C. Optional | `./bin/agent-cli graphify --force` forwards to `graphify-ensure.sh --force` (today `--force` exists only on the shell script; mistyping `graphify ensure` already fails). |

**Verify:**

1. Temporarily move/rename `graphify-out/graph.json`, run ensure so rebuild soft-fails (or stub), then `./bin/agent-cli graphify --json` → `usable: false` / `graphPresent: false` (not a false `ok: true` for agents).
2. Restore graph; ensure fresh → `usable: true`, `fresh: true`.
3. Git hook path still exits 0 on soft-fail (manual or `bash ops/tooling/graphify-ensure.sh` with induced failure).

---

## 3. Docs / skill one-liners (small)

Update so the next agent does not rediscover the trap:

| File | Add |
|------|-----|
| `docs/agent/graphify.md` | Note: `graphify-out/` must **not** be in `.cursorignore`; sandbox must read/write it. Point at this usability doc if friction returns. |
| `.cursor/rules/graphify.mdc` and/or `~/.agents/skills/graphify/SKILL.md` (portfolio mirror if present) | Same one-liner + “prefer `./bin/agent-cli graphify --json` and check `usable` before query”. |
| `AGENTS.md` Graphify row (if space) | Optional pointer to `docs/agent/graphify-agent-usability.md` once landed; otherwise leave progressive disclosure via graphify.md. |

Do **not** bloat always-on rules; keep the long checklist here.

---

## 4. Out of scope (do not boil the ocean)

- Raising default `graphify query` token budget (agents can pass `--budget`)
- Teaching the AST graph about prose-only CV strings (`CV_SKILL_GROUPS` ↔ `SKILL_TAGS` having no directed path is data shape, not ensure)
- Installing `pypdf` / `tree_sitter_sql` unless needed for a separate extract quality task
- Committing `graphify-out/` into git

---

## 5. Acceptance checklist

- [ ] `.cursorignore` no longer ignores `graphify-out/`
- [ ] `.gitignore` still ignores `graphify-out/`
- [ ] Sandbox Shell (no `all`) can read `graph.json` and run `graphify query`
- [ ] `./bin/agent-cli graphify --json` exposes usable/graphPresent (names may vary) and does not claim success when graph missing
- [ ] `--force` forwarded from agent-cli **or** documented as script-only with a clear help line
- [ ] Short note in `docs/agent/graphify.md` (+ skill/rule pointer as needed)
- [ ] Separate commit from unrelated portfolio features; merge to `development` per portfolio branching

## 6. Suggested commit message

```
fix(agent): make graphify usable under Cursor sandbox

Stop ignoring graphify-out in .cursorignore; report usable/graphPresent from agent-cli so soft-fail hooks do not look like a healthy graph.
```
