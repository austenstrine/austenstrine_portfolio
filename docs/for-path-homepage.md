# Tailored `/for/[slug]` homepage

One homepage shell (`HomepageShell`). `/` = default tailor. `/for/[slug]` = same shell + overlay.

## Add a target

1. Skill map the JD (truth-only). Prefer Project `internal/` notes.
2. Prefer admin HUD (**Ctrl+`**): **for/** → **+ new slug**, fill fields, **Save** → writes `apps/web/src/data/experience/for-targets.json`.
3. Or edit that JSON directly:
   - `slug`
   - `headline` (framing title; not a fake employer title claim)
   - `blurb` (evidenced overlap only; `LOREM_IPSUM:<id>` + this map if gaps)
   - `skillSet` (`SkillTag[]` from `experience-skills.ts` / `skill-tags.json`)
   - optional `preExpandHighlightIds` (default = reverse-inheritance match on `skillSet`)
4. Default `/` title+blurb: `apps/web/src/data/experience/homepage.json` (same HUD **homepage** node).
5. Tag experience highlights/details in `roles.json` so match can find them.
   **SSOT:** job/education narrative lives in `roles.json` at CV verbosity;
   `/cv` reads those roles — do not hardcode parallel bullets in `CvDocument.tsx`.
   **Thin ‖ rich:** collapsed UI = `summary`; expanded/print = rich `details`
   (parallel on one highlight — fill detail without deleting the thin summary).
6. Unknown slug → **404** (`notFound()`), not silent default home.

## Schema sketch

```
homepage.json {
  headline, blurb,
  skillSet?: SkillTag[],
  preExpandHighlightIds?: string[]
}

for-targets.json {
  targets: [{
    slug, headline, blurb,
    skillSet: SkillTag[],
    preExpandHighlightIds?: string[]
  }]
}

HomepageTailorConfig {
  headline, blurb,
  skillSet: SkillTag[],
  preExpandHighlightIds: string[]
}

ExperienceRole { tags?, highlights: ExperienceHighlight[] }
ExperienceHighlight { id, summary, tags?, details: ExperienceDetail[] }
ExperienceDetail { id, text, tags? }  // leaf; tags bubble up
```

Reverse inheritance: detail → highlight → role. Siblings do not inherit sideways.

## Owned paths (this land)

- Shell/UI: `HomepageShell`, `HeroSection`, `ExperienceSection`, `homepage-tailor`, `app/page.tsx`, `app/for/[slug]/`
- Data: `experience/roles.json`, `experience/skill-tags.json`, `experience/homepage.json`, `experience/for-targets.json` via loaders `experience.ts`, `experience-skills.ts`, `for-targets.ts`
- Admin: Nest `experience-admin` + `ExperienceAdminHud`
- Docs: this file + `lorem-ipsum-map.md` + `experience/README.md`
