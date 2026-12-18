import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { mkdtempSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { SecurityService } from '../auth/security/security.service';
import {
	ExperienceAdminService,
	LOCAL_EXPERIENCE_ADMIN_FILE,
} from './experience-admin.service';
import { SUPERVENDOR_ADMIN_EMAIL } from '../catalog/ensure-supervendor';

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

describe('ExperienceAdminService admin email', () => {
	const service = new ExperienceAdminService(new SecurityService());
	const localEmail = 'local-experience-admin@localhost';
	const prevNodeEnv = process.env.NODE_ENV;
	const prevAdminFile = process.env.EXPERIENCE_LOCAL_ADMIN_FILE;
	let adminFile = '';

	beforeEach(() => {
		const dir = mkdtempSync(join(tmpdir(), 'experience-local-admin-'));
		adminFile = join(dir, LOCAL_EXPERIENCE_ADMIN_FILE);
		writeFileSync(adminFile, JSON.stringify({ email: localEmail }), 'utf8');
		process.env.EXPERIENCE_LOCAL_ADMIN_FILE = adminFile;
		process.env.NODE_ENV = 'development';
	});

	afterEach(() => {
		if(prevNodeEnv === undefined) {
			delete process.env.NODE_ENV;
		}
		else {
			process.env.NODE_ENV = prevNodeEnv;
		}
		if(prevAdminFile === undefined) {
			delete process.env.EXPERIENCE_LOCAL_ADMIN_FILE;
		}
		else {
			process.env.EXPERIENCE_LOCAL_ADMIN_FILE = prevAdminFile;
		}
	});

	it('still accepts the supervendor admin email', () => {
		expect(() => service.assertAdminEmail(SUPERVENDOR_ADMIN_EMAIL)).not.toThrow();
	});

	it('accepts the local-only email when NODE_ENV is not production', () => {
		expect(() => service.assertAdminEmail(localEmail)).not.toThrow();
	});

	it('rejects the local-only email when NODE_ENV is production', () => {
		process.env.NODE_ENV = 'production';
		expect(() => service.assertAdminEmail(localEmail)).toThrow(ForbiddenException);
		expect(() => service.assertAdminEmail(SUPERVENDOR_ADMIN_EMAIL)).not.toThrow();
	});

	it('rejects an unknown email', () => {
		expect(() => service.assertAdminEmail('nobody@example.com')).toThrow(
			/Experience admin is reserved/,
		);
	});
});

