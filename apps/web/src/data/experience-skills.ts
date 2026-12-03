/**
 * Opinionated skill tags for experience trees.
 * Reverse inheritance: detail → highlight → role (bubble up for match).
 * Siblings do not inherit sideways.
 *
 * Agents: `SKILL_TAG_DEFS` / `SKILL_TAGS` + tags on `experience.ts` highlights
 * are the tailor/match vocabulary + Skills-section SSOT (label + category).
 * Prefer editing tags/defs here and `experience.ts` over hardcoding skill lists
 * in `cv-content.ts` or section JSX — see `experience.ts` header.
 *
 * Thin vs rich (same highlight node — both always exist):
 * - Collapsed UI → `summary` (thin / condensed).
 * - Expanded UI → `details[].text` (rich / CV-length).
 * - Print/PDF → rich detail when non-lorem; else summary (`highlightPrintLine`).
 * - `thinHighlight()` = known thin summary + LOREM detail until rich copy lands.
 * - `richHighlight(summary, detailText)` = keep summary thin; put full prose in detail.
 *   Do not “replace thin with rich” by deleting the short summary — they run in parallel.
 */

export const SKILL_CATEGORIES = [
	'Frontend',
	'Backend',
	'Data & search',
	'Mobile',
	'Infrastructure',
	'How I work',
] as const;

export type SkillCategory = (typeof SKILL_CATEGORIES)[number];

/**
 * Skill-tag SSOT: id (match / reverse-inherit), user-facing label, optional
 * homepage/CV category. Tags without `category` stay match vocabulary only.
 * Homepage `#skills` + CV skill grid derive groups from tags present on
 * software professional experience (union), grouped by `category`.
 */
export const SKILL_TAG_DEFS = [
	// Frontend
	{ id: 'nextjs', label: 'Next.js', category: 'Frontend' },
	{ id: 'react', label: 'React', category: 'Frontend' },
	{ id: 'typescript', label: 'TypeScript', category: 'Frontend' },
	{ id: 'tailwind', label: 'Tailwind CSS', category: 'Frontend' },
	{ id: 'mui', label: 'MUI', category: 'Frontend' },
	{ id: 'html', label: 'HTML5', category: 'Frontend' },
	{ id: 'css', label: 'CSS3', category: 'Frontend' },
	{ id: 'chartjs', label: 'Chart.js', category: 'Frontend' },
	{ id: 'javascript', label: 'JavaScript', category: 'Frontend' },
	{ id: 'jquery', label: 'jQuery', category: 'Frontend' },
	// Backend
	{ id: 'nodejs', label: 'Node.js', category: 'Backend' },
	{ id: 'nestjs', label: 'NestJS (Nest.js)', category: 'Backend' },
	{ id: 'php', label: 'PHP', category: 'Backend' },
	{ id: 'laravel', label: 'Laravel', category: 'Backend' },
	{ id: 'api-integrations', label: 'REST APIs', category: 'Backend' },
	{ id: 'prisma', label: 'Prisma', category: 'Backend' },
	{ id: 'swagger', label: 'Swagger', category: 'Backend' },
	{ id: 'stripe', label: 'Stripe', category: 'Backend' },
	// Data & search
	{ id: 'postgres', label: 'PostgreSQL (Postgres)', category: 'Data & search' },
	{ id: 'mysql', label: 'MySQL', category: 'Data & search' },
	{ id: 'mongodb', label: 'MongoDB', category: 'Data & search' },
	{ id: 'elasticsearch', label: 'Elasticsearch', category: 'Data & search' },
	{ id: 'opensearch', label: 'OpenSearch', category: 'Data & search' },
	{ id: 'unbxd', label: 'Unbxd', category: 'Data & search' },
	{ id: 'redis', label: 'Redis', category: 'Data & search' },
	{ id: 'search', label: 'Search', category: 'Data & search' },
	// Mobile
	{ id: 'swift', label: 'Swift', category: 'Mobile' },
	{ id: 'ios', label: 'iOS', category: 'Mobile' },
	{ id: 'sqlite', label: 'SQLite', category: 'Mobile' },
	{ id: 'dart', label: 'Dart', category: 'Mobile' },
	{ id: 'flutter', label: 'Flutter', category: 'Mobile' },
	{ id: 'mobile', label: 'Mobile', category: 'Mobile' },
	// Infrastructure
	{ id: 'aws', label: 'AWS', category: 'Infrastructure' },
	{ id: 'ubuntu', label: 'Ubuntu', category: 'Infrastructure' },
	{ id: 'apache', label: 'Apache', category: 'Infrastructure' },
	{ id: 'bash', label: 'Bash', category: 'Infrastructure' },
	{ id: 'git', label: 'Git', category: 'Infrastructure' },
	{ id: 'ci-cd', label: 'CI/CD', category: 'Infrastructure' },
	{ id: 'devops', label: 'DevOps', category: 'Infrastructure' },
	// How I work (labels migrate CV soft-skill copy)
	{ id: 'delivery', label: 'Unsupervised ownership', category: 'How I work' },
	{ id: 'product-collaboration', label: 'Product-owner communication', category: 'How I work' },
	{ id: 'mentorship', label: 'Junior mentorship', category: 'How I work' },
	// Match vocabulary only (no Skills-section category)
	{ id: 'support', label: 'Support' },
	{ id: 'full-stack', label: 'Full-stack' },
	{ id: 'ecommerce', label: 'E-commerce' },
	{ id: 'seniority', label: 'Seniority' },
	{ id: 'cs-foundation', label: 'CS foundation' },
	{ id: 'python', label: 'Python' },
	{ id: 'java', label: 'Java' },
	{ id: 'cpp', label: 'C++' },
	{ id: 'ops', label: 'Operations' },
	{ id: 'sales', label: 'Sales' },
	{ id: 'theater', label: 'Theater' },
	{ id: 'education', label: 'Education' },
	{ id: 'leadership', label: 'Leadership' },
] as const;

/**
 * Optional category list copy when joined labels would lose migrated CV prose
 * (Mobile context, How I work soft skills). Presence still requires ≥1 tagged
 * skill in that category on experience.
 */
export const SKILL_CATEGORY_LIST_OVERRIDES: Partial<
	Record<SkillCategory, string>
> = {
	Mobile:
		'Swift (iOS) and SQLite on a paid in-house app at GO Green. Dart/Flutter used there as well; TypeScript, Node.js, and React also from that period.',
	'How I work':
		'Unsupervised ownership, product-owner communication, junior mentorship, production incident response.',
};

export type SkillTagDef = (typeof SKILL_TAG_DEFS)[number];
export type SkillTag = SkillTagDef['id'];

export const SKILL_TAGS: readonly SkillTag[] = SKILL_TAG_DEFS.map(
	(def) => def.id,
);

const SKILL_TAG_BY_ID: ReadonlyMap<SkillTag, SkillTagDef> = new Map(
	SKILL_TAG_DEFS.map((def) => [def.id, def]),
);

export function skillTagDef(tag: SkillTag): SkillTagDef {
	const def = SKILL_TAG_BY_ID.get(tag);
	if(!def) {
		throw new Error(`Unknown skill tag: ${tag}`);
	}
	return def;
}

export type SkillGroup = {
	label: SkillCategory;
	list: string;
};

/**
 * Group present tags into Skills/CV rows. Order follows SKILL_CATEGORIES;
 * within a group, registry order. Omits empty categories.
 */
export function skillGroupsFromPresentTags(
	present: readonly SkillTag[],
): SkillGroup[] {
	const have = new Set<SkillTag>(present);
	const groups: SkillGroup[] = [];
	for(const category of SKILL_CATEGORIES) {
		const labels: string[] = [];
		for(const def of SKILL_TAG_DEFS) {
			if(!('category' in def) || def.category !== category) {
				continue;
			}
			if(!have.has(def.id)) {
				continue;
			}
			// Skip umbrella "Mobile" label when sibling stack tags already list.
			if(def.id === 'mobile' && labels.length > 0) {
				continue;
			}
			if(def.id === 'search' && labels.length > 0) {
				continue;
			}
			labels.push(def.label);
		}
		if(labels.length === 0) {
			continue;
		}
		groups.push({
			label: category,
			list: SKILL_CATEGORY_LIST_OVERRIDES[category] ?? labels.join(', '),
		});
	}
	return groups;
}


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
