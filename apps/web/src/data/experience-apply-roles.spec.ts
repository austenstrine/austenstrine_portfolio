import {
	applyExperienceRoles,
	getExperienceDataVersion,
	professionalExperience,
	workExperienceRoles,
	type ExperienceRole,
} from './experience';

describe('applyExperienceRoles', () => {
	const snapshot = JSON.parse(
		JSON.stringify(professionalExperience),
	) as ExperienceRole[];
	const startVersion = getExperienceDataVersion();

	afterEach(() => {
		applyExperienceRoles(snapshot);
	});

	it('replaces in-memory roles and derived lists without a new array identity', () => {
		const first = professionalExperience[0];
		expect(first).toBeDefined();
		const nextTitle = `${first.title} (reloaded)`;
		applyExperienceRoles([
			{
				...first,
				title: nextTitle,
			},
			...snapshot.slice(1),
		]);
		expect(professionalExperience[0]?.title).toBe(nextTitle);
		expect(
			workExperienceRoles.find((role) => role.id === first.id)?.title,
		).toBe(
			first.category === 'professional' ? nextTitle : first.title,
		);
		expect(getExperienceDataVersion()).toBeGreaterThan(startVersion);
	});
});
