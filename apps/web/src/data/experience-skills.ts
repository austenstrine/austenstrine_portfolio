/**
 * Opinionated skill tags for experience trees.
 * Reverse inheritance: detail → highlight → role (bubble up for match).
 * Siblings do not inherit sideways.
 *
 * Agents: `SKILL_TAGS` + tags on `experience.ts` highlights are the tailor/match
 * vocabulary. Keep tags aligned with CV-level truth in experience blurbs.
 * Prefer editing `experience.ts` (SSOT) over duplicating stacks in `/cv` JSX —
 * see the file header on `experience.ts`.
 *
 * Thin vs rich (same highlight node — both always exist):
 * - Collapsed UI → `summary` (thin / condensed).
 * - Expanded UI → `details[].text` (rich / CV-length).
 * - Print/PDF → rich detail when non-lorem; else summary (`highlightPrintLine`).
 * - `thinHighlight()` = known thin summary + LOREM detail until rich copy lands.
 * - `richHighlight(summary, detailText)` = keep summary thin; put full prose in detail.
 *   Do not “replace thin with rich” by deleting the short summary — they run in parallel.
 */

export const SKILL_TAGS = [
	'full-stack',
	'api-integrations',
	'mentorship',
	'typescript',
	'nodejs',
	'react',
	'nextjs',
	'nestjs',
	'ecommerce',
	'aws',
	'mobile',
	'delivery',
	'product-collaboration',
	'cs-foundation',
	'seniority',
	'php',
	'laravel',
	'javascript',
	'jquery',
	'search',
	'elasticsearch',
	'opensearch',
	'unbxd',
	'mysql',
	'mongodb',
	'redis',
	'ios',
	'swift',
	'flutter',
	'dart',
	'sqlite',
	'bash',
	'postgres',
	'prisma',
	'swagger',
	'chartjs',
	'tailwind',
	'mui',
	'html',
	'css',
	'ubuntu',
	'apache',
	'git',
	'ci-cd',
	'python',
	'java',
	'cpp',
	'stripe',
	'devops',
	'support',
	'sales',
	'ops',
	'theater',
	'education',
	'leadership',
] as const;

export type SkillTag = (typeof SKILL_TAGS)[number];

export type ExperienceDetail = {
	id: string;
	text: string;
	tags?: readonly SkillTag[];
};

export type ExperienceHighlight = {
	id: string;
	/** Thin: condensed line when the row is collapsed. */
	summary: string;
	/**
	 * Rich: expanded body when the row is open.
	 * May include `LOREM_IPSUM:<id>` until filled; print prefers non-lorem text.
	 */
	details: readonly ExperienceDetail[];
	tags?: readonly SkillTag[];
};

export function isLoremIpsum(text: string): boolean {
	return text.startsWith('LOREM_IPSUM:');
}

export function loremIdFromText(text: string): string | null {
	if(!isLoremIpsum(text)) {
		return null;
	}
	return text.slice('LOREM_IPSUM:'.length);
}

/** True when any detail leaf is still a LOREM_IPSUM placeholder. */
export function highlightHasLorem(
	highlight: ExperienceHighlight,
): boolean {
	return highlight.details.some((detail) => isLoremIpsum(detail.text));
}

/**
 * Hard guard: never pre-expand highlights whose expanded body is lorem.
 * Tailored `/for` must not open LOREM_IPSUM panels by default.
 */
export function filterPreExpandWithoutLorem(
	ids: readonly string[],
	highlightsById: ReadonlyMap<string, ExperienceHighlight>,
): string[] {
	return ids.filter((id) => {
		const highlight = highlightsById.get(id);
		if(!highlight) {
			return false;
		}
		return !highlightHasLorem(highlight);
	});
}

/** Tags declared on this highlight plus tags on its detail leaves. */
export function highlightEffectiveTags(
	highlight: ExperienceHighlight,
): readonly SkillTag[] {
	const set = new Set<SkillTag>(highlight.tags ?? []);
	for(const detail of highlight.details) {
		for(const tag of detail.tags ?? []) {
			set.add(tag);
		}
	}
	return [...set];
}

/** Role tags plus every descendant highlight/detail tag (reverse inheritance). */
export function roleEffectiveTags(role: {
	tags?: readonly SkillTag[];
	highlights: readonly ExperienceHighlight[];
}): readonly SkillTag[] {
	const set = new Set<SkillTag>(role.tags ?? []);
	for(const highlight of role.highlights) {
		for(const tag of highlightEffectiveTags(highlight)) {
			set.add(tag);
		}
	}
	return [...set];
}

export function tagsMatchSkillSet(
	tags: readonly SkillTag[],
	skillSet: readonly SkillTag[],
): boolean {
	if(skillSet.length === 0) {
		return false;
	}
	const want = new Set(skillSet);
	return tags.some((tag) => want.has(tag));
}

export function highlightMatchesSkillSet(
	highlight: ExperienceHighlight,
	skillSet: readonly SkillTag[],
): boolean {
	return tagsMatchSkillSet(highlightEffectiveTags(highlight), skillSet);
}

export function roleMatchesSkillSet(
	role: {
		tags?: readonly SkillTag[];
		highlights: readonly ExperienceHighlight[];
	},
	skillSet: readonly SkillTag[],
): boolean {
	return tagsMatchSkillSet(roleEffectiveTags(role), skillSet);
}

/** Highlight ids under a role that match the skill set (for pre-expand). */
export function matchingHighlightIds(
	role: {
		highlights: readonly ExperienceHighlight[];
	},
	skillSet: readonly SkillTag[],
): string[] {
	return role.highlights
		.filter((highlight) => highlightMatchesSkillSet(highlight, skillSet))
		.map((highlight) => highlight.id);
}

/**
 * Thin summary + rich detail in parallel.
 * `summary` stays condensed (collapsed); `detailText` is the expanded/print body.
 */
export function richHighlight(
	id: string,
	summary: string,
	detailText: string,
	tags?: readonly SkillTag[],
	detailTags?: readonly SkillTag[],
): ExperienceHighlight {
	return {
		id,
		summary,
		tags,
		details: [
			{
				id: `${id}-d0`,
				text: detailText,
				tags: detailTags ?? tags,
			},
		],
	};
}

/**
 * Thin known fact only: collapsed summary is truth; expanded body is LOREM until
 * upgraded via `richHighlight` (same id) with CV-length detail.
 */
export function thinHighlight(
	id: string,
	summary: string,
	tags?: readonly SkillTag[],
): ExperienceHighlight {
	return {
		id,
		summary,
		tags,
		details: [
			{
				id: `${id}-d0`,
				text: `LOREM_IPSUM:${id}-d0`,
				tags,
			},
		],
	};
}

/**
 * Print/PDF lines: rich (non-lorem detail) when present; else thin summary.
 * Keeps print free of LOREM_IPSUM tokens.
 */
export function highlightPrintLine(highlight: ExperienceHighlight): string {
	const real = highlight.details
		.map((detail) => detail.text)
		.filter((text) => !isLoremIpsum(text));
	if(real.length > 0) {
		return real.join(' ');
	}
	return highlight.summary;
}

export function rolePrintBullets(role: {
	highlights: readonly ExperienceHighlight[];
}): string[] {
	return role.highlights.map(highlightPrintLine);
}
