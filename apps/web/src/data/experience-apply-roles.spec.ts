import {
	applyExperienceRoles,
	getExperienceDataVersion,
	highlightHasExpandableDetail,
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

	it('recomputes expandable detail after roles reload', () => {
		const role = professionalExperience.find((row) => (
			row.highlights.some((highlight) => (
				!highlightHasExpandableDetail(highlight)
			))
		));
		expect(role).toBeDefined();
		const highlight = role!.highlights.find((row) => (
			!highlightHasExpandableDetail(row)
		));
		expect(highlight).toBeDefined();
		const detail = highlight!.details?.[0];
		expect(detail).toBeDefined();

		applyExperienceRoles(professionalExperience.map((row) => {
			if(row.id !== role!.id) {
				return row;
			}
			return {
				...row,
				highlights: row.highlights.map((item) => {
					if(item.id !== highlight!.id) {
						return item;
					}
					return {
						...item,
						details: (item.details ?? []).map((leaf, index) => (
							index === 0
								? { ...leaf, text: 'Reloaded rich detail.' }
								: leaf
						)),
					};
				}),
			};
		}));

		const gained = professionalExperience
			.find((row) => row.id === role!.id)
			?.highlights.find((item) => item.id === highlight!.id);
		expect(highlightHasExpandableDetail(gained!)).toBe(true);

		applyExperienceRoles(snapshot);
		const lost = professionalExperience
			.find((row) => row.id === role!.id)
			?.highlights.find((item) => item.id === highlight!.id);
		expect(highlightHasExpandableDetail(lost!)).toBe(false);
	});
});
