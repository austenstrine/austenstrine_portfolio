import rolesJson from './experience/roles.json';
import {
	normalizeRolesLeafTags,
	type ExperienceHighlight,
} from './experience-skills';

/**
 * SSOT for resume/experience copy (agents — prefer this pattern):
 * - Edit roles/highlights in `experience/roles.json` (skill tags in
 *   `experience/skill-tags.json`), or use the admin HUD Save.
 * - `/cv` (`CvDocument`), timeline print, and tailored `/for` must read from
 *   `professionalExperience` — do not hardcode duplicate job bullets in the CV.
 * - Verbosity target = full CV: expanding+selecting every node then printing
 *   should match `/cv`. Prefer CV-length **detail** text; keep **summary** thin.
 * - Unenriched detail text is JSON `null`. Missing/null details: show the
 *   summary only — no expand control, no empty detail panel.
 * - Thin ‖ rich on every highlight: collapsed homepage and `/for` show the
 *   `summary` only, normal weight. Expanded keeps that summary bold, then rich
 *   `details`, as one inline paragraph. Print uses rich details. Filling a
 *   leaf means writing rich detail — do not erase the thin summary.
 * - Tags belong only on leaves (detail nodes, including null-text leaves; or
 *   a role/highlight with no children). `normalizeRolesLeafTags` pushes any
 *   leftover branch tags down.
 * - Source notes / long-form memory: `linkedin-recommendations/additional-details.txt`
 *   (fold into highlights JSON; do not leave truth only in that file).
 * - Skill groups for `/cv` derive from software professional tags here +
 *   `SKILL_TAG_DEFS` in `experience-skills.ts`. Homepage `#skills` on `/` uses
 *   every experience leaf tag; `/for/[slug]` uses that target's `skillSet`.
 *   `cv-content.ts` keeps summary paragraphs only as chrome; job/education
 *   narratives live in the JSON tree.
 */

export type ExperienceKind = 'software' | 'non-software';

/** Timeline facet separate from software/non-software; AND’d with kind includes. */
export type ExperienceCategory =
	| 'professional'
	| 'education'
	| 'extracurricular';

export type ExperienceRole = {
	id: string;
	kind: ExperienceKind;
	category: ExperienceCategory;
	title: string;
	organization: string;
	/** Omit when unknown (do not invent a year). */
	dates?: string;
	location?: string;
	/** Allowed only when `highlights` is empty (this role is a leaf). */
	tags?: readonly string[];
	highlights: readonly ExperienceHighlight[];
};

export const professionalExperience: ExperienceRole[] =
	normalizeRolesLeafTags(rolesJson as ExperienceRole[]);

export const softwareExperience = professionalExperience.filter(
	(role) => role.kind === 'software',
);

export const otherRecentExperience = professionalExperience.filter(
	(role) => role.kind === 'non-software',
);

export const workExperienceRoles = professionalExperience.filter(
	(role) => role.category === 'professional',
);

export const educationExperienceRoles = professionalExperience.filter(
	(role) => role.category === 'education',
);

export const extracurricularExperienceRoles = professionalExperience.filter(
	(role) => role.category === 'extracurricular',
);

/** `/cv` primary Experience section — software professional roles only. */
export const cvPrimaryExperienceRoles = professionalExperience.filter(
	(role) => role.kind === 'software' && role.category === 'professional',
);

/** `/cv` Additional Experience table — non-software professional roles. */
export const cvAdditionalExperienceRoles = professionalExperience.filter(
	(role) => role.kind === 'non-software' && role.category === 'professional',
);

let experienceDataVersion = 0;
const experienceDataListeners = new Set<() => void>();

function replaceRoleList(
	target: ExperienceRole[],
	next: readonly ExperienceRole[],
) {
	target.splice(0, target.length, ...next);
}

function rebuildDerivedExperienceLists() {
	replaceRoleList(
		softwareExperience,
		professionalExperience.filter((role) => role.kind === 'software'),
	);
	replaceRoleList(
		otherRecentExperience,
		professionalExperience.filter((role) => role.kind === 'non-software'),
	);
	replaceRoleList(
		workExperienceRoles,
		professionalExperience.filter((role) => role.category === 'professional'),
	);
	replaceRoleList(
		educationExperienceRoles,
		professionalExperience.filter((role) => role.category === 'education'),
	);
	replaceRoleList(
		extracurricularExperienceRoles,
		professionalExperience.filter(
			(role) => role.category === 'extracurricular',
		),
	);
	replaceRoleList(
		cvPrimaryExperienceRoles,
		professionalExperience.filter(
			(role) => role.kind === 'software' && role.category === 'professional',
		),
	);
	replaceRoleList(
		cvAdditionalExperienceRoles,
		professionalExperience.filter(
			(role) => (
				role.kind === 'non-software' && role.category === 'professional'
			),
		),
	);
}

/** Replace in-memory roles from a fresh `roles.json` read. Does not write disk. */
export function applyExperienceRoles(roles: readonly ExperienceRole[]) {
	replaceRoleList(
		professionalExperience,
		normalizeRolesLeafTags(roles as ExperienceRole[]),
	);
	rebuildDerivedExperienceLists();
	experienceDataVersion += 1;
	for(const listener of experienceDataListeners) {
		listener();
	}
}

export function subscribeExperienceData(listener: () => void) {
	experienceDataListeners.add(listener);
	return () => {
		experienceDataListeners.delete(listener);
	};
}

export function getExperienceDataVersion() {
	return experienceDataVersion;
}

export {
	filterPreExpandWithoutLorem,
	highlightDetailTexts,
	highlightDisplayParagraph,
	highlightEffectiveTags,
	highlightHasExpandableDetail,
	highlightHasLorem,
	highlightMatchesSkillSet,
	isLoremIpsum,
	matchingHighlightIds,
	roleEffectiveTags,
	roleMatchesSkillSet,
	rolePrintBullets,
} from './experience-skills';
export type {
	ExperienceDetail,
	ExperienceHighlight,
	SkillTag,
} from './experience-skills';
