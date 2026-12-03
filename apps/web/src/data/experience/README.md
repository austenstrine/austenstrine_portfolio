# Experience JSON SSOT

Committed source of truth for portfolio experience + skill tags.

| File | Contents |
|------|----------|
| `roles.json` | Experience roles, highlights (thin `summary` + rich `details`) |
| `skill-tags.json` | Skill tag registry (`categories` + `tags`) |

TypeScript loaders: `../experience.ts`, `../experience-skills.ts`. Consumers (homepage, `/cv`, `/for`) import those modules — never patch `.ts` for copy.

## Save (admin HUD)

Signed-in `admin@austenstrine.dev` only. Nest `PUT /api/experience-admin` writes **only** these JSON files (never `.ts`).

Local/dev: Nest must resolve this directory (cwd under monorepo, or set `EXPERIENCE_JSON_DIR` to this folder’s absolute path). Live/production without a writable checkout mount returns an error — Save is checkout-oriented.
