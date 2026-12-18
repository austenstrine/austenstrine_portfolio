import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { SaveExperienceDto } from './save-experience.dto';

type DetailPayload = {
	id: string;
	text: string | null;
	tags?: string[];
};

function basePayload() {
	return {
		roles: [
			{
				id: 'lumber',
				kind: 'software',
				category: 'professional',
				title: 'Engineer',
				organization: 'Lumber',
				highlights: [
					{
						id: 'lumber-h0',
						summary: 'Built APIs',
						details: [
							{
								id: 'lumber-h0-d0',
								text: null,
								tags: ['nestjs'],
							},
						] as DetailPayload[],
					},
				],
			},
		],
		skillTags: {
			categories: ['Languages'],
			tags: [{ id: 'nestjs', label: 'NestJS', category: 'Languages' }],
		},
		homepage: {
			headline: 'Hi',
			blurb: 'About',
			skillSet: ['nestjs'],
			preExpandHighlightIds: [],
		},
		forTargets: {
			targets: [],
		},
	};
}

describe('SaveExperienceDto', () => {
	it('accepts a newly added role with required fields', async () => {
		const payload = basePayload();
		payload.roles.push({
			id: 'role',
			kind: 'non-software',
			category: 'education',
			title: '',
			organization: '',
			highlights: [],
		});
		payload.roles[0].kind = 'non-software';
		payload.roles[0].category = 'extracurricular';
		const dto = plainToInstance(SaveExperienceDto, payload);
		const errors = await validate(dto, {
			whitelist: true,
			forbidNonWhitelisted: true,
		});
		expect(errors).toEqual([]);
	});

	it('accepts a new highlight with null detail text and a new null-text detail', async () => {
		const payload = basePayload();
		payload.roles[0].highlights.push({
			id: 'lumber-h1',
			summary: '',
			details: [
				{
					id: 'lumber-h1-d0',
					text: null,
				},
			],
		});
		payload.roles[0].highlights[0].details.push({
			id: 'lumber-h0-d1',
			text: null,
		});
		const dto = plainToInstance(SaveExperienceDto, payload);
		const errors = await validate(dto, {
			whitelist: true,
			forbidNonWhitelisted: true,
		});
		expect(errors).toEqual([]);
	});

	it('rejects a new role missing required kind', async () => {
		const payload = basePayload() as {
			roles: Array<Record<string, unknown>>;
		};
		payload.roles.push({
			id: 'role',
			category: 'professional',
			title: '',
			organization: '',
			highlights: [],
		});
		const dto = plainToInstance(SaveExperienceDto, payload);
		const errors = await validate(dto, {
			whitelist: true,
			forbidNonWhitelisted: true,
		});
		expect(errors.length).toBeGreaterThan(0);
	});
});
