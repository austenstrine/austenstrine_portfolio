import { BadRequestException } from '@nestjs/common';
import { ExperienceAdminService } from './experience-admin.service';

describe('ExperienceAdminService leaf tags', () => {
	const service = new ExperienceAdminService({
		normalizeEmail: (email: string) => email,
	} as never);

	it('accepts tags on detail leaves and leaf roles', () => {
		expect(() => service.assertLeafOnlyTags([
			{
				id: 'lumber',
				highlights: [
					{
						id: 'lumber-h0',
						details: [{ tags: ['nestjs'] }],
					},
				],
			},
			{
				id: 'edu-chico-hs',
				tags: ['education'],
				highlights: [],
			},
		])).not.toThrow();
	});

	it('rejects tags on a role or highlight branch', () => {
		expect(() => service.assertLeafOnlyTags([
			{
				id: 'lumber',
				tags: ['full-stack'],
				highlights: [
					{
						id: 'lumber-h0',
						details: [{ tags: ['nestjs'] }],
					},
				],
			},
		])).toThrow(BadRequestException);

		expect(() => service.assertLeafOnlyTags([
			{
				id: 'gogreen',
				highlights: [
					{
						id: 'gogreen-h0',
						tags: ['php'],
						details: [{ tags: ['php'] }],
					},
				],
			},
		])).toThrow(/Tags belong only on leaves/);
	});
});
