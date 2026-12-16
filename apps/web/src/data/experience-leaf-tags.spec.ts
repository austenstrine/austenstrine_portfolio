import rolesJson from './experience/roles.json';
import skillTagsJson from './experience/skill-tags.json';
import { professionalExperience } from './experience';
import {
	branchTagPaths,
	highlightEffectiveTags,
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
			for(const detail of highlight.details) {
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
			normalized[0].highlights[0].details[0].tags,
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

	it('puts helper tags on the detail leaf', () => {
		const rich = richHighlight('h', 'thin', 'rich', ['delivery']);
		expect(rich.tags).toBeUndefined();
		expect(rich.details[0].tags).toEqual(['delivery']);
		const thin = thinHighlight('h2', 'thin', ['support']);
		expect(thin.tags).toBeUndefined();
		expect(thin.details[0].tags).toEqual(['support']);
	});
});
