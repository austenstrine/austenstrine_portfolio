/**
 * Opinionated skill tags for experience trees.
 * Reverse inheritance: detail → highlight → role (bubble up for match).
 * Siblings do not inherit sideways.
 *
 * Agents: tag SSOT is `experience/skill-tags.json` (+ roles in
 * `experience/roles.json`). Prefer editing JSON (or the admin HUD Save)
 * over hardcoding skill lists in `cv-content.ts` or section JSX.
 *
 * Thin vs rich (same highlight node — both always exist):
 * - Collapsed UI → `summary` (thin / condensed).
 * - Expanded UI → `details[].text` (rich / CV-length).
 * - Print/PDF → rich detail when non-lorem; else summary (`highlightPrintLine`).
 * - `thinHighlight()` = known thin summary + LOREM detail until rich copy lands.
 * - `richHighlight(summary, detailText)` = keep summary thin; put full prose in detail.
 *   Do not “replace thin with rich” by deleting the short summary — they run in parallel.
 */

import skillTagsJson from './experience/skill-tags.json';

export const SKILL_CATEGORIES = skillTagsJson.categories as unknown as readonly [
	'Frontend',
	'Backend',
	'Data & search',
	'Mobile',
	'Infrastructure',
	'How I work',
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
 * only. Homepage `#skills` + CV skill grid derive groups from tags present on
 * software professional experience (union), grouped by `category`.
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
