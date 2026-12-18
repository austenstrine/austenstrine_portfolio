/**
 * Shared CV chrome copy (summary paragraphs + skill groups).
 *
 * Agents — preferred pattern:
 * - Job / role bullets and education narratives: `experience/roles.json` (SSOT)
 *   via `experience.ts` loaders.
 * - `/cv` must render experience from `professionalExperience` filters
 *   (`cvPrimaryExperienceRoles`, `cvAdditionalExperienceRoles`,
 *   `educationExperienceRoles`, `extracurricularExperienceRoles`), not
 *   hardcoded `<li>` job lists in `CvDocument.tsx`.
 * - Skill groups: derived from experience skill tags (`experience/skill-tags.json`
 *   via `experience-skills.ts`) — do not hardcode a parallel skill list here.
 * - Verbosity: CV-complete rich **details**; keep highlight **summaries** thin
 *   (collapsed). Unenriched detail text is `null`; fill from CV /
 *   `additional-details.txt` when a real expansion exists.
 */

import { cvPrimaryExperienceRoles } from './experience';
import {
	SKILL_TAGS,
	roleEffectiveTags,
	skillGroupsFromPresentTags,
	type SkillGroup,
	type SkillTag,
} from './experience-skills';

export const CV_SUMMARY_PARAGRAPHS = [
	'I\'m a Senior Product, Catalog, and Search Software Engineer who has been programming (and loving it) since 2016, including 6 1/2 years of professional experience developing several production e-commerce sites. I specialize in owning features end to end and I partner very well with product owners. I\'m objectively a force stack multiplier in small teams when I have leeway to move fast and drill deep.',
	'My skills as an engineer are uniquely complimented by earlier sales, theater, and customer-service roles. In those roles I experienced a wide range of personalities, needs, tastes, preferences, desires, and skill levels, which inform the kinds of decisions I make when shipping features and products that will please both product owners and users.',
] as const;

export type CvSkillGroup = SkillGroup;

const REGISTERED_SKILL_TAGS = new Set<string>(SKILL_TAGS);

/** Union of leaf tags on software professional roles, registry ids only. */
export function skillTagsFromSoftwareExperience(): SkillTag[] {
	const set = new Set<SkillTag>();
	for(const role of cvPrimaryExperienceRoles) {
		for(const tag of roleEffectiveTags(role)) {
			if(REGISTERED_SKILL_TAGS.has(tag)) {
				set.add(tag as SkillTag);
			}
		}
	}
	return [...set];
}

/** `/cv` skill groups — software professional leaf tags + category. */
export const CV_SKILL_GROUPS: CvSkillGroup[] = skillGroupsFromPresentTags(
	skillTagsFromSoftwareExperience(),
);
