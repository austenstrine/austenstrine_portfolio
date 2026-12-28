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

type ExperienceLists = {
	professionalExperience: ExperienceRole[];
	softwareExperience: ExperienceRole[];
	otherRecentExperience: ExperienceRole[];
	workExperienceRoles: ExperienceRole[];
	educationExperienceRoles: ExperienceRole[];
	extracurricularExperienceRoles: ExperienceRole[];
	cvPrimaryExperienceRoles: ExperienceRole[];
	cvAdditionalExperienceRoles: ExperienceRole[];
};

type ExperienceDataStore = {
	lists: ExperienceLists;
	version: number;
	listeners: Set<() => void>;
};

function makeExperienceLists(roles: ExperienceRole[]): ExperienceLists {
	const professionalExperience = roles;
	return {
		professionalExperience,
		softwareExperience: professionalExperience.filter(
			(role) => role.kind === 'software',
		),
		otherRecentExperience: professionalExperience.filter(
			(role) => role.kind === 'non-software',
		),
		workExperienceRoles: professionalExperience.filter(
			(role) => role.category === 'professional',
		),
		educationExperienceRoles: professionalExperience.filter(
			(role) => role.category === 'education',
		),
		extracurricularExperienceRoles: professionalExperience.filter(
			(role) => role.category === 'extracurricular',
		),
		cvPrimaryExperienceRoles: professionalExperience.filter(
			(role) => (
				role.kind === 'software' && role.category === 'professional'
			),
		),
		cvAdditionalExperienceRoles: professionalExperience.filter(
			(role) => (
				role.kind === 'non-software' && role.category === 'professional'
			),
		),
	};
}

const MODULE_LISTS = makeExperienceLists(
	normalizeRolesLeafTags(rolesJson as ExperienceRole[]),
);

const MODULE_STORE: ExperienceDataStore = {
	lists: MODULE_LISTS,
	version: 0,
	listeners: new Set(),
};

/**
 * Layout HUD and page widgets can load this module twice. Share one
 * client store so JSON reload updates the same arrays the page reads.
 */
function experienceDataStore(): ExperienceDataStore {
	if(typeof window === 'undefined') {
		return MODULE_STORE;
	}
	const host = window as Window & {
		__experienceData?: ExperienceDataStore;
	};
	if(!host.__experienceData) {
		host.__experienceData = MODULE_STORE;
	}
	return host.__experienceData;
}

const experienceLists = experienceDataStore().lists;

export const professionalExperience: ExperienceRole[] =
	experienceLists.professionalExperience;

export const softwareExperience = experienceLists.softwareExperience;

export const otherRecentExperience = experienceLists.otherRecentExperience;

export const workExperienceRoles = experienceLists.workExperienceRoles;

export const educationExperienceRoles = experienceLists.educationExperienceRoles;

export const extracurricularExperienceRoles =
	experienceLists.extracurricularExperienceRoles;

/** `/cv` primary Experience section — software professional roles only. */
export const cvPrimaryExperienceRoles =
	experienceLists.cvPrimaryExperienceRoles;

/** `/cv` Additional Experience table — non-software professional roles. */
export const cvAdditionalExperienceRoles =
	experienceLists.cvAdditionalExperienceRoles;

function replaceRoleList(
	target: ExperienceRole[],
	next: readonly ExperienceRole[],
) {
	target.splice(0, target.length, ...next);
}

function rebuildDerivedExperienceLists(lists: ExperienceLists) {
	replaceRoleList(
		lists.softwareExperience,
		lists.professionalExperience.filter((role) => role.kind === 'software'),
	);
	replaceRoleList(
		lists.otherRecentExperience,
		lists.professionalExperience.filter(
			(role) => role.kind === 'non-software',
		),
	);
	replaceRoleList(
		lists.workExperienceRoles,
		lists.professionalExperience.filter(
			(role) => role.category === 'professional',
		),
	);
	replaceRoleList(
		lists.educationExperienceRoles,
		lists.professionalExperience.filter(
			(role) => role.category === 'education',
		),
	);
	replaceRoleList(
		lists.extracurricularExperienceRoles,
		lists.professionalExperience.filter(
			(role) => role.category === 'extracurricular',
		),
	);
	replaceRoleList(
		lists.cvPrimaryExperienceRoles,
		lists.professionalExperience.filter(
			(role) => (
				role.kind === 'software' && role.category === 'professional'
			),
		),
	);
	replaceRoleList(
		lists.cvAdditionalExperienceRoles,
		lists.professionalExperience.filter(
			(role) => (
				role.kind === 'non-software' && role.category === 'professional'
			),
		),
	);
}

/** Replace in-memory roles from a fresh `roles.json` read. Does not write disk. */
export function applyExperienceRoles(roles: readonly ExperienceRole[]) {
	const store = experienceDataStore();
	replaceRoleList(
		store.lists.professionalExperience,
		normalizeRolesLeafTags(roles as ExperienceRole[]),
	);
	rebuildDerivedExperienceLists(store.lists);
	store.version += 1;
	for(const listener of store.listeners) {
		listener();
	}
}

export function subscribeExperienceData(listener: () => void) {
	const store = experienceDataStore();
	store.listeners.add(listener);
	return () => {
		store.listeners.delete(listener);
	};
}

export function getExperienceDataVersion() {
	return experienceDataStore().version;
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
