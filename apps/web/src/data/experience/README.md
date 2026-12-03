# Experience JSON SSOT

Committed source of truth for portfolio experience + skill tags.

| File | Contents |
|------|----------|
| `roles.json` | Experience roles, highlights (thin `summary` + rich `details`) |
| `skill-tags.json` | Skill tag registry (`categories` + `tags`) |

TypeScript loaders: `../experience.ts`, `../experience-skills.ts`. Consumers (homepage, `/cv`, `/for`) import those modules — never patch `.ts` for copy.

## Save (admin HUD)

Signed-in `admin@austenstrine.dev` only. Nest `PUT /api/experience-admin` writes **only** these JSON files (never `.ts`).

### Where writes are allowed

| Context | Behavior |
|---------|----------|
| Local host Nest (`NODE_ENV!=production`, not Docker) | Auto-resolve monorepo candidates that already contain both JSON files |
| Docker or `NODE_ENV=production` | **Requires** `EXPERIENCE_JSON_DIR` (absolute path to this folder). No auto-write of image-bundled trees — otherwise `503` |
| HUD | Calls `GET /api/experience-admin/status`; Save disabled when `writable: false` |

Example (host Nest writing this worktree/checkout):

```bash
EXPERIENCE_JSON_DIR=/absolute/path/to/apps/web/src/data/experience
```
