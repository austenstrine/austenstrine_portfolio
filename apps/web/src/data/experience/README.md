# Experience JSON SSOT

Committed source of truth for portfolio experience, skill tags, homepage tailor, and `/for/[slug]` overlays.

| File | Contents |
|------|----------|
| `roles.json` | Experience roles, highlights (thin `summary` + rich `details`). Unenriched detail `text` is `null`. Tags live only on leaves |
| `skill-tags.json` | Skill tag registry (`categories` + `tags`) |
| `homepage.json` | Default `/` hero `headline` + `blurb` (+ optional `skillSet` / `preExpandHighlightIds`) |
| `for-targets.json` | `{ "targets": [ { slug, headline, blurb, skillSet, preExpandHighlightIds? } ] }` |

TypeScript loaders: `../experience.ts`, `../experience-skills.ts`, `../for-targets.ts`. `SITE_HEADLINE` / `SITE_BLURB` in `lib/site.ts` read `homepage.json`. Consumers import those modules — never patch `.ts` for copy.

## Save (admin HUD)

Reserved signed-in admin only (server-enforced). Nest `PUT /api/experience-admin` writes **only** these JSON files (never `.ts`). Status: `GET /api/experience-admin/status` → `{ dir, writable, reason }`. HUD login never prefills or names the admin address.

### Create `/for/` slug

In the HUD left pane under **for/**, use **+ new slug**. Enter a path segment (`[A-Za-z0-9][A-Za-z0-9._-]{0,127}`), edit headline/blurb/skills, **Save**. That appends to `for-targets.json`. Refresh the site after save so Next picks up the new route (unknown slug still 404 until the JSON lists it).

### Where writes are allowed

| Context | Behavior |
|---------|----------|
| Local dssh Docker | Root `.env` sets `EXPERIENCE_JSON_DIR=/app/apps/web/src/data/experience` (monorepo bind-mounted at `/app`). Without the env, Nest still accepts that path when it already contains both role JSON files and is writable |
| Host Nest (`NODE_ENV!=production`) | Auto-resolve monorepo candidates that already contain `roles.json` + `skill-tags.json` |
| `NODE_ENV=production` / image without mount | Requires a writable `EXPERIENCE_JSON_DIR` bind; otherwise `503`. Live compose does not mount this folder |
| HUD | Disables Save when `writable: false`; shows `reason` + `dir` |

After changing `.env`, restart Nest (`dssh backend restart` in a user terminal).
