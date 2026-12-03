# Experience JSON SSOT

Committed source of truth for portfolio experience + skill tags.

| File | Contents |
|------|----------|
| `roles.json` | Experience roles, highlights (thin `summary` + rich `details`) |
| `skill-tags.json` | Skill tag registry (`categories` + `tags`) |

TypeScript loaders: `../experience.ts`, `../experience-skills.ts`. Consumers (homepage, `/cv`, `/for`) import those modules — never patch `.ts` for copy.

## Save (admin HUD)

Reserved signed-in admin only (server-enforced). Nest `PUT /api/experience-admin` writes **only** these JSON files (never `.ts`). Status: `GET /api/experience-admin/status` → `{ dir, writable, reason }`. HUD login never prefills or names the admin address.

### Where writes are allowed

| Context | Behavior |
|---------|----------|
| Local dssh Docker | Root `.env` sets `EXPERIENCE_JSON_DIR=/app/apps/web/src/data/experience` (monorepo bind-mounted at `/app`). Without the env, Nest still accepts that path when it already contains both JSON files and is writable |
| Host Nest (`NODE_ENV!=production`) | Auto-resolve monorepo candidates that already contain both JSON files |
| `NODE_ENV=production` / image without mount | Requires a writable `EXPERIENCE_JSON_DIR` bind; otherwise `503`. Live compose does not mount this folder |
| HUD | Disables Save when `writable: false`; shows `reason` + `dir` |

After changing `.env`, restart Nest (`dssh backend restart` in a user terminal).
