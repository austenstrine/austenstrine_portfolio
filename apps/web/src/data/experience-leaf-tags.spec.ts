import rolesJson from './experience/roles.json';
import skillTagsJson from './experience/skill-tags.json';
import { CV_SKILL_GROUPS } from './cv-content';
import { professionalExperience } from './experience';
import {
	DEFAULT_HOMEPAGE_TAILOR,
	getForTarget,
	skillGroupsForHomepage,
} from './for-targets';
import {
	branchTagPaths,
	highlightDisplayParagraph,
	highlightEffectiveTags,
	highlightHasExpandableDetail,
	normalizeRolesLeafTags,
	roleEffectiveTags,
	richHighlight,
	thinHighlight,
	type ExperienceRoleTree,
} from './experience-skills';

function rolesTagIds(roles: ExperienceRoleTree[]): string[] {
	const ids: string[] = [];
	const seen = new Set<string>();
	const add = (tags: readonly string[] | undefined) => {
		for(const tag of tags ?? []) {
			if(seen.has(tag)) {
				continue;
			}
			seen.add(tag);
			ids.push(tag);
		}
	};
	for(const role of roles) {
		add(role.tags);
		for(const highlight of role.highlights) {
			add(highlight.tags);
			for(const detail of highlight.details ?? []) {
				add(detail.tags);
			}
		}
	}
	return ids;
}

describe('experience leaf tags', () => {
	it('keeps committed roles.json tags on leaves only', () => {
		expect(branchTagPaths(rolesJson as ExperienceRoleTree[])).toEqual([]);
		expect(branchTagPaths(professionalExperience)).toEqual([]);
	});

	it('registers every roles.json tag in skill-tags.json', () => {
		const registered = new Set(skillTagsJson.tags.map((tag) => tag.id));
		const missing = rolesTagIds(rolesJson as ExperienceRoleTree[])
			.filter((id) => !registered.has(id));
		expect(missing).toEqual([]);
	});

	it('shows software leaf tags in CV skill groups', () => {
		const grouped = CV_SKILL_GROUPS.map((group) => group.list).join(', ');
		const softwareTags = new Set<string>();
		for(const role of professionalExperience) {
			if(role.kind !== 'software' || role.category !== 'professional') {
				continue;
			}
			for(const tag of roleEffectiveTags(role)) {
				softwareTags.add(tag);
			}
		}
		const defs = new Map(skillTagsJson.tags.map((tag) => [tag.id, tag]));
		const missingFromGroups: string[] = [];
		for(const id of softwareTags) {
			const def = defs.get(id);
			if(!def?.category) {
				continue;
			}
			// Grouping omits umbrella Mobile/Search when sibling stack tags list.
			if(id === 'mobile' || id === 'search') {
				continue;
			}
			if(!grouped.includes(def.label)) {
				missingFromGroups.push(id);
			}
		}
		expect(missingFromGroups).toEqual([]);
		expect(grouped).toContain('API');
		expect(grouped).toContain('SQL');
		expect(grouped).toContain('Regex');
		expect(grouped).not.toContain('Woodworking');
	});

	it('shows every experience leaf skill on the untailored homepage', () => {
		const grouped = skillGroupsForHomepage(DEFAULT_HOMEPAGE_TAILOR.skillSet)
			.map((group) => group.list)
			.join(', ');
		expect(grouped).toContain('Woodworking');
		expect(grouped).toContain('Customer service');
		expect(grouped).toContain('SQL');
		expect(grouped).toContain('Next.js');
	});

	it('shows only the for-target skillSet on a tailored homepage', () => {
		const redo = getForTarget('REDO-Senior-Staff-Software-Engineer');
		expect(redo).not.toBeNull();
		const grouped = skillGroupsForHomepage(redo!.skillSet)
			.map((group) => `${group.label}: ${group.list}`)
			.join('\n');
		expect(grouped).toContain('TypeScript');
		expect(grouped).toContain('React');
		expect(grouped).toContain('REST APIs');
		expect(grouped).toContain('Node.js');
		expect(grouped).toContain('Junior mentorship');
		expect(grouped).not.toContain('Woodworking');
		expect(grouped).not.toContain('SQL');
		expect(grouped).not.toContain('Next.js');
		expect(grouped).not.toContain('Customer service');
	});

	it('gives every newly registered roles tag a category', () => {
		const originalUncategorized = new Set([
			'support',
			'full-stack',
			'ecommerce',
			'seniority',
			'cs-foundation',
			'python',
			'java',
			'cpp',
			'ops',
			'sales',
			'theater',
			'education',
			'leadership',
		]);
		const roleIds = new Set(rolesTagIds(rolesJson as ExperienceRoleTree[]));
		const uncategorizedNew = skillTagsJson.tags
			.filter((tag) => roleIds.has(tag.id) && !tag.category)
			.map((tag) => tag.id)
			.filter((id) => !originalUncategorized.has(id));
		expect(uncategorizedNew).toEqual([]);
	});

	it('collects match tags from detail leaves, not highlight or role branches', () => {
		const lumber = professionalExperience.find((role) => role.id === 'lumber');
		expect(lumber).toBeDefined();
		expect(lumber?.tags).toBeUndefined();
		const tags = roleEffectiveTags(lumber!);
		expect(tags).toEqual(expect.arrayContaining([
			'full-stack',
			'nextjs',
			'nestjs',
			'typescript',
		]));
		const first = lumber!.highlights[0];
		expect(first.tags).toBeUndefined();
		expect(highlightEffectiveTags(first).length).toBeGreaterThan(0);
		expect(first.details?.[0]?.text).toEqual(expect.any(String));
		expect(highlightHasExpandableDetail(first)).toBe(true);
	});

	it('keeps tags on a leaf role that has no highlights', () => {
		const leaf = professionalExperience.find(
			(role) => role.id === 'edu-chico-hs',
		);
		expect(leaf?.highlights).toEqual([]);
		expect(leaf?.tags).toEqual(['education']);
		expect(roleEffectiveTags(leaf!)).toEqual(['education']);
	});

	it('pushes leftover branch tags onto descendant leaves', () => {
		const normalized = normalizeRolesLeafTags<ExperienceRoleTree>([
			{
				id: 'role-a',
				tags: ['ops'],
				highlights: [
					{
						id: 'h0',
						summary: 'thin',
						tags: ['sales'],
						details: [
							{
								id: 'h0-d0',
								text: 'rich',
							},
						],
					},
				],
			},
		]);
		expect(branchTagPaths(normalized)).toEqual([]);
		expect(normalized[0].tags).toBeUndefined();
		expect(normalized[0].highlights[0].tags).toBeUndefined();
		expect(
			normalized[0].highlights[0].details?.[0]?.tags,
		).toEqual([
			'sales',
			'ops',
		]);
		expect(highlightEffectiveTags(normalized[0].highlights[0])).toEqual([
			'sales',
			'ops',
		]);
		expect(roleEffectiveTags(normalized[0])).toEqual(['sales', 'ops']);
	});

	it('keeps summary and details as one inline paragraph', () => {
		const lumber = professionalExperience.find((role) => role.id === 'lumber');
		const highlight = lumber!.highlights[0];
		const paragraph = highlightDisplayParagraph(highlight);
		const detail = (highlight.details?.[0]?.text ?? '')
			.replace(/\s+/g, ' ')
			.trim();
		expect(paragraph.startsWith(`${highlight.summary} `)).toBe(true);
		expect(paragraph).toContain(detail);
		expect(paragraph.includes('\n')).toBe(false);
	});

	it('keeps leaf tags when unenriched detail text is null', () => {
		const gogreen = professionalExperience.find((role) => role.id === 'gogreen');
		const copied = gogreen!.highlights.find((h) => h.id === 'gogreen-h1');
		expect(copied).toBeDefined();
		expect(copied!.details?.[0]?.text).toBeNull();
		expect(copied!.tags).toBeUndefined();
		expect(highlightEffectiveTags(copied!).length).toBeGreaterThan(0);
		expect(highlightHasExpandableDetail(copied!)).toBe(false);
		expect(highlightDisplayParagraph(copied!)).toBe(copied!.summary);
		expect(copied!.summary.includes('…')).toBe(false);
	});

	it('restores ellipsis summaries and leaves the detail text null', () => {
		const gogreen = professionalExperience.find((role) => role.id === 'gogreen');
		const restored = gogreen!.highlights.find((h) => h.id === 'gogreen-h2');
		expect(restored).toBeDefined();
		expect(restored!.summary.endsWith('…')).toBe(false);
		expect(restored!.summary.endsWith('...')).toBe(false);
		expect(restored!.summary).toContain('normalized plumbersstock.com');
		expect(restored!.details?.[0]?.text).toBeNull();
		expect(highlightHasExpandableDetail(restored!)).toBe(false);
	});

	it('treats missing details as a non-expandable summary leaf', () => {
		expect(highlightHasExpandableDetail({
			id: 'h-missing',
			summary: 'Only the summary.',
		})).toBe(false);
		expect(highlightHasExpandableDetail({
			id: 'h-null-details',
			summary: 'Only the summary.',
			details: null,
		})).toBe(false);
	});

	it('puts helper tags on the detail leaf', () => {
		const rich = richHighlight('h', 'thin', 'rich', ['delivery']);
		expect(rich.tags).toBeUndefined();
		expect(rich.details?.[0]?.tags).toEqual(['delivery']);
		const thin = thinHighlight('h2', 'thin', ['support']);
		expect(thin.tags).toBeUndefined();
		expect(thin.details?.[0]?.tags).toEqual(['support']);
		expect(thin.details?.[0]?.text).toBeNull();
	});
});
