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

	it('accepts tags on a null-text detail leaf and on a highlight with no details', () => {
		expect(() => service.assertLeafOnlyTags([
			{
				id: 'gogreen',
				highlights: [
					{
						id: 'gogreen-h1',
						details: [{ tags: ['ios'] }],
					},
				],
			},
			{
				id: 'plain',
				highlights: [
					{
						id: 'plain-h0',
						tags: ['support'],
						details: null,
					},
				],
			},
		])).not.toThrow();
	});

	it('accepts a newly added leaf role, with or without tags', () => {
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
				id: 'role',
				highlights: [],
			},
			{
				id: 'role-1',
				tags: ['support'],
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

	it('rejects tags left on a role after it gains a highlight', () => {
		expect(() => service.assertLeafOnlyTags([
			{
				id: 'role',
				tags: ['support'],
				highlights: [
					{
						id: 'role-h0',
						details: [{}],
					},
				],
			},
		])).toThrow(/Tags belong only on leaves/);
	});
});

