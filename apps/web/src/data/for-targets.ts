import homepageJson from './experience/homepage.json';
import forTargetsJson from './experience/for-targets.json';
import {
	SKILL_TAGS,
	filterPreExpandWithoutLorem,
	matchingHighlightIds,
	roleEffectiveTags,
	skillGroupsFromPresentTags,
	type ExperienceHighlight,
	type SkillGroup,
	type SkillTag,
} from './experience-skills';
import { professionalExperience } from './experience';

function experienceHighlightsById(): Map<string, ExperienceHighlight> {
	const map = new Map<string, ExperienceHighlight>();
	for(const role of professionalExperience) {
		for(const highlight of role.highlights) {
			map.set(highlight.id, highlight);
		}
	}
	return map;
}

export type ForTargetConfig = {
	slug: string;
	/** Hero / framing title. Truthful framing, not a fake employer title claim. */
	headline: string;
	blurb: string;
	/** Skills used for reverse-inheritance match → pre-expand, and for `/for` `#skills`. */
	skillSet: readonly SkillTag[];
	/** Optional explicit pre-expand; default = all matching highlight ids. */
	preExpandHighlightIds?: readonly string[];
};

export type HomepageTailorConfig = {
	headline: string;
	blurb: string;
	skillSet: readonly SkillTag[];
	preExpandHighlightIds: readonly string[];
};

type HomepageJson = {
	headline: string;
	blurb: string;
	skillSet?: readonly SkillTag[];
	preExpandHighlightIds?: readonly string[];
};

type ForTargetsFile = {
	targets: ForTargetConfig[];
};

const homepage = homepageJson as HomepageJson;
const forTargetsFile = forTargetsJson as ForTargetsFile;

export const DEFAULT_HOMEPAGE_TAILOR: HomepageTailorConfig = {
	headline: homepage.headline,
	blurb: homepage.blurb,
	skillSet: homepage.skillSet ?? [],
	preExpandHighlightIds: homepage.preExpandHighlightIds
		? [...homepage.preExpandHighlightIds]
		: [],
};

/** REDO + other `/for/[slug]` overlays — SSOT in `experience/for-targets.json`. */
export const FOR_TARGETS: Record<string, ForTargetConfig> = Object.fromEntries(
	forTargetsFile.targets.map((target) => [target.slug, target]),
);

const REGISTERED_SKILL_TAGS = new Set<string>(SKILL_TAGS);

/** Union of leaf tags on every experience role, registry ids only. */
export function skillTagsFromAllExperience(): SkillTag[] {
	const set = new Set<SkillTag>();
	for(const role of professionalExperience) {
		for(const tag of roleEffectiveTags(role)) {
			if(REGISTERED_SKILL_TAGS.has(tag)) {
				set.add(tag as SkillTag);
			}
		}
	}
	return [...set];
}

/**
 * Homepage `#skills` set. Empty `skillSet` means every experience leaf tag.
 * A `/for` target with a non-empty `skillSet` shows that selection only.
 */
export function skillGroupsForHomepage(
	skillSet: readonly SkillTag[],
): SkillGroup[] {
	const present = skillSet.length === 0
		? skillTagsFromAllExperience()
		: skillSet.filter((tag) => REGISTERED_SKILL_TAGS.has(tag));
	return skillGroupsFromPresentTags(present);
}

export function preExpandIdsForSkillSet(
	skillSet: readonly SkillTag[],
): string[] {
	if(skillSet.length === 0) {
		return [];
	}
	const raw = professionalExperience.flatMap((role) =>
		matchingHighlightIds(role, skillSet),
	);
	return filterPreExpandWithoutLorem(raw, experienceHighlightsById());
}

export function resolveHomepageTailor(
	partial?: Partial<HomepageTailorConfig> | null,
): HomepageTailorConfig {
	if(!partial) {
		return DEFAULT_HOMEPAGE_TAILOR;
	}
	const skillSet = partial.skillSet ?? DEFAULT_HOMEPAGE_TAILOR.skillSet;
	const rawPreExpand =
		partial.preExpandHighlightIds
		?? (
			skillSet.length > 0
				? preExpandIdsForSkillSet(skillSet)
				: DEFAULT_HOMEPAGE_TAILOR.preExpandHighlightIds
		);
	const preExpandHighlightIds = filterPreExpandWithoutLorem(
		rawPreExpand,
		experienceHighlightsById(),
	);
	return {
		headline: partial.headline ?? DEFAULT_HOMEPAGE_TAILOR.headline,
		blurb: partial.blurb ?? DEFAULT_HOMEPAGE_TAILOR.blurb,
		skillSet,
		preExpandHighlightIds,
	};
}

export function getForTarget(
	slug: string,
): HomepageTailorConfig | null {
	const target = FOR_TARGETS[slug];
	if(!target) {
		return null;
	}
	return resolveHomepageTailor({
		headline: target.headline,
		blurb: target.blurb,
		skillSet: target.skillSet,
		preExpandHighlightIds: target.preExpandHighlightIds
			? [...target.preExpandHighlightIds]
			: preExpandIdsForSkillSet(target.skillSet),
	});
}

/** Stable list for docs / audits / generateStaticParams. */
export function listForTargetSlugs(): string[] {
	return forTargetsFile.targets.map((target) => target.slug);
}
