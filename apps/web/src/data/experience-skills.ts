/**
 * Opinionated skill tags for experience trees.
 * Tags live only on leaves. Branches (a role with highlights, a highlight
 * with details) must not carry `tags`. Match still bubbles leaf tags up.
 * Siblings do not inherit sideways.
 *
 * Agents: tag SSOT is `experience/skill-tags.json` (+ roles in
 * `experience/roles.json`). Prefer editing JSON (or the admin HUD Save)
 * over hardcoding skill lists in `cv-content.ts` or section JSX.
 *
 * Thin vs rich (same highlight node):
 * - Collapsed homepage `/` and `/for/[slug]` show the `summary` only, normal weight.
 * - Expanded keeps that summary bold, then the details, as one inline paragraph.
 *   No left rule. No newline between the summary and the details.
 * - Unenriched detail text is JSON `null` (JSON cannot store `undefined`).
 *   Missing/null/empty details: summary only, no expand control.
 * - Print/PDF → rich detail when non-lorem; else summary (`highlightPrintLine`).
 * - `thinHighlight()` = known summary + null detail text until rich copy lands.
 * - `richHighlight(summary, detailText)` = keep summary thin; put full prose in detail.
 *   Do not delete the short summary — collapsed UI still needs it.
 */

import skillTagsJson from './experience/skill-tags.json';

export const SKILL_CATEGORIES = skillTagsJson.categories as unknown as readonly [
	'Frontend',
	'Backend',
	'Data & search',
	'Mobile',
	'Infrastructure',
	'How I work',
	'Operations',
];

export type SkillCategory = (typeof SKILL_CATEGORIES)[number];

export type SkillTagDef = {
	id: string;
	label: string;
	category?: SkillCategory;
};

/**
 * Skill-tag SSOT (JSON): id (match / reverse-inherit), user-facing label,
 * optional homepage/CV category. Tags without `category` stay match vocabulary
 * only. Grouped `#skills` and `/cv` still omit uncategorized tags. Homepage `/`
 * shows every categorized tag on any experience leaf. `/for/[slug]` shows that
 * target's `skillSet`. `/cv` still unions software professional leaves only.
 */
export const SKILL_TAG_DEFS: readonly SkillTagDef[] = skillTagsJson.tags.map(
	(tag) => {
		if(tag.category) {
			return {
				id: tag.id,
				label: tag.label,
				category: tag.category as SkillCategory,
			};
		}
		return {
			id: tag.id,
			label: tag.label,
		};
	},
);

export type SkillTag = (typeof skillTagsJson.tags)[number]['id'];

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
			if(!def.category || def.category !== category) {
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
			list: labels.join(', '),
		});
	}
	return groups;
}


export type ExperienceDetail = {
	id: string;
	/** `null` when this leaf has no expanded body. JSON cannot store undefined. */
	text: string | null;
	/** Leaf tags. Free-form ids; registry `SkillTag` is a subset. */
	tags?: readonly string[];
};

export type ExperienceHighlight = {
	id: string;
	/** Thin: condensed line when the row is collapsed. */
	summary: string;
	/**
	 * Rich: expanded body when the row is open.
	 * Missing, null, or empty means the highlight is summary-only.
	 * Detail `text` may be `null` (unenriched leaf; tags stay on that leaf).
	 * May include `LOREM_IPSUM:<id>` until filled; print prefers non-lorem text.
	 */
	details?: readonly ExperienceDetail[] | null;
	/** Allowed only when `details` is missing, null, or empty (this highlight is a leaf). */
	tags?: readonly string[];
};

export type ExperienceRoleTree = {
	id?: string;
	tags?: readonly string[];
	highlights: readonly ExperienceHighlight[];
};

export function highlightDetails(
	highlight: ExperienceHighlight,
): readonly ExperienceDetail[] {
	return highlight.details ?? [];
}

/** Trimmed non-null detail strings, in leaf order. */
export function highlightDetailTexts(
	highlight: ExperienceHighlight,
): string[] {
	const texts: string[] = [];
	for(const detail of highlightDetails(highlight)) {
		if(typeof detail.text !== 'string') {
			continue;
		}
		const text = detail.text.replace(/\s+/g, ' ').trim();
		if(text.length === 0) {
			continue;
		}
		texts.push(text);
	}
	return texts;
}

/** True when at least one detail leaf has real expanded body text. */
export function highlightHasExpandableDetail(
	highlight: ExperienceHighlight,
): boolean {
	return highlightDetailTexts(highlight).length > 0;
}

function uniqueTags(tags: readonly string[]): string[] {
	const seen = new Set<string>();
	const out: string[] = [];
	for(const tag of tags) {
		if(seen.has(tag)) {
			continue;
		}
		seen.add(tag);
		out.push(tag);
	}
	return out;
}

function mergeTags(
	existing: readonly string[] | undefined,
	extra: readonly string[],
): string[] | undefined {
	const merged = uniqueTags([...(existing ?? []), ...extra]);
	return merged.length > 0 ? merged : undefined;
}

/**
 * Push branch tags onto descendant leaves and drop them from branches.
 * Leaf roles (no highlights) and leaf highlights (no details) keep their tags.
 */
export function normalizeRolesLeafTags<T extends ExperienceRoleTree>(
	roles: readonly T[],
): T[] {
	return roles.map((role) => {
		const highlights: ExperienceHighlight[] = role.highlights.map((highlight) => {
			const details = highlightDetails(highlight).map((detail) => ({ ...detail }));
			if(details.length === 0) {
				return {
					...highlight,
					details: highlight.details == null
						? highlight.details
						: details,
				};
			}
			const inherited = highlight.tags ?? [];
			const nextDetails = details.map((detail) => {
				const tags = mergeTags(detail.tags, inherited);
				if(tags) {
					return { ...detail, tags };
				}
				const { tags: _drop, ...rest } = detail;
				return rest;
			});
			const { tags: _highlightTags, ...highlightRest } = highlight;
			return {
				...highlightRest,
				details: nextDetails,
			};
		});

		if(highlights.length === 0) {
			return {
				...role,
				highlights,
			};
		}

		const inherited = role.tags ?? [];
		const nextHighlights: ExperienceHighlight[] = highlights.map((highlight) => {
			if(highlightDetails(highlight).length === 0) {
				const tags = mergeTags(highlight.tags, inherited);
				if(tags) {
					return { ...highlight, tags };
				}
				const { tags: _drop, ...rest } = highlight;
				return rest;
			}
			return {
				...highlight,
				details: highlightDetails(highlight).map((detail) => {
					const tags = mergeTags(detail.tags, inherited);
					if(tags) {
						return { ...detail, tags };
					}
					return detail;
				}),
			};
		});
		const { tags: _roleTags, ...roleRest } = role;
		return {
			...roleRest,
			highlights: nextHighlights,
		};
	}) as T[];
}

/** Paths where a branch still carries `tags`. */
export function branchTagPaths(
	roles: readonly ExperienceRoleTree[],
): string[] {
	const paths: string[] = [];
	for(const role of roles) {
		const roleId = role.id ?? '?';
		if(role.highlights.length > 0 && role.tags !== undefined) {
			paths.push(`role:${roleId}`);
		}
		for(const highlight of role.highlights) {
			if(
				highlightDetails(highlight).length > 0
				&& highlight.tags !== undefined
			) {
				paths.push(`highlight:${highlight.id}`);
			}
		}
	}
	return paths;
}

export function isLoremIpsum(text: string | null | undefined): boolean {
	return typeof text === 'string' && text.startsWith('LOREM_IPSUM:');
}

export function loremIdFromText(text: string | null | undefined): string | null {
	if(!isLoremIpsum(text) || typeof text !== 'string') {
		return null;
	}
	return text.slice('LOREM_IPSUM:'.length);
}

/** True when any detail leaf is still a LOREM_IPSUM placeholder. */
export function highlightHasLorem(
	highlight: ExperienceHighlight,
): boolean {
	return highlightDetails(highlight).some((detail) => isLoremIpsum(detail.text));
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
		return highlightHasExpandableDetail(highlight)
			&& !highlightHasLorem(highlight);
	});
}

/** Leaf tags for this highlight. Branch `tags` are ignored. */
export function highlightEffectiveTags(
	highlight: ExperienceHighlight,
): readonly string[] {
	const details = highlightDetails(highlight);
	if(details.length === 0) {
		return uniqueTags(highlight.tags ?? []);
	}
	const set = new Set<string>();
	for(const detail of details) {
		for(const tag of detail.tags ?? []) {
			set.add(tag);
		}
	}
	return [...set];
}

/** Leaf tags under this role. Branch `tags` are ignored when highlights exist. */
export function roleEffectiveTags(role: {
	tags?: readonly string[];
	highlights: readonly ExperienceHighlight[];
}): readonly string[] {
	if(role.highlights.length === 0) {
		return uniqueTags(role.tags ?? []);
	}
	const set = new Set<string>();
	for(const highlight of role.highlights) {
		for(const tag of highlightEffectiveTags(highlight)) {
			set.add(tag);
		}
	}
	return [...set];
}

export function tagsMatchSkillSet(
	tags: readonly string[],
	skillSet: readonly string[],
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
		tags?: readonly string[];
		highlights: readonly ExperienceHighlight[];
	},
	skillSet: readonly string[],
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
 * Thin summary + rich detail on one highlight.
 * Tags go on the detail leaf. `summary` stays condensed (collapsed);
 * `detailText` is the expanded/print body.
 */
export function richHighlight(
	id: string,
	summary: string,
	detailText: string,
	tags?: readonly string[],
	detailTags?: readonly string[],
): ExperienceHighlight {
	const leafTags = detailTags ?? tags;
	return {
		id,
		summary,
		details: [
			{
				id: `${id}-d0`,
				text: detailText,
				...(leafTags && leafTags.length > 0
					? { tags: uniqueTags(leafTags) }
					: {}),
			},
		],
	};
}

/**
 * Thin known fact only: collapsed summary is truth; detail text is null until
 * upgraded via `richHighlight` (same id) with CV-length detail.
 * Tags go on the detail leaf.
 */
export function thinHighlight(
	id: string,
	summary: string,
	tags?: readonly string[],
): ExperienceHighlight {
	return {
		id,
		summary,
		details: [
			{
				id: `${id}-d0`,
				text: null,
				...(tags && tags.length > 0
					? { tags: uniqueTags(tags) }
					: {}),
			},
		],
	};
}

/**
 * Homepage / for-page highlight paragraph: summary first, then detail text.
 * One string for one node. Empty details leave the summary alone.
 */
export function highlightDisplayParagraph(
	highlight: ExperienceHighlight,
): string {
	const details = highlightDetailTexts(highlight);
	if(details.length === 0) {
		return highlight.summary;
	}
	return [
		highlight.summary,
		...details,
	].join(' ');
}

/**
 * Print/PDF lines: rich (non-lorem detail) when present; else thin summary.
 * Keeps print free of LOREM_IPSUM tokens.
 */
export function highlightPrintLine(highlight: ExperienceHighlight): string {
	const real = highlightDetailTexts(highlight)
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
