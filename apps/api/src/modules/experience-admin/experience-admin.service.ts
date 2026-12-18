import {
	BadRequestException,
	ForbiddenException,
	Injectable,
	ServiceUnavailableException,
} from '@nestjs/common';
import {
	accessSync,
	constants,
	existsSync,
	mkdirSync,
	readFileSync,
	writeFileSync,
} from 'fs';
import { dirname, join, resolve } from 'path';
import { SUPERVENDOR_ADMIN_EMAIL } from '../catalog/ensure-supervendor';
import { SecurityService } from '../auth/security/security.service';
import type { SaveExperienceDto } from './dto/save-experience.dto';

const ROLES_FILE = 'roles.json';
const SKILL_TAGS_FILE = 'skill-tags.json';
const HOMEPAGE_FILE = 'homepage.json';
const FOR_TARGETS_FILE = 'for-targets.json';

/** In-container path when dssh bind-mounts the monorepo at `/app`. */
export const DOCKER_BIND_EXPERIENCE_DIR =
	'/app/apps/web/src/data/experience';

const WRITE_UNAVAILABLE =
	'Experience JSON write unavailable. Set EXPERIENCE_JSON_DIR to a writable checkout path (local dssh: /app/apps/web/src/data/experience). Production/image without a bind mount stays refused.';

const FOR_SLUG_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;

/** Gitignored local credential file. Production never reads it. */
export const LOCAL_EXPERIENCE_ADMIN_FILE = '.experience-local-admin.json';

export type ExperienceAdminStatus = {
	dir: string;
	writable: boolean;
	reason: string | null;
};

@Injectable()
export class ExperienceAdminService {
	constructor(private readonly security: SecurityService) {}

	assertAdminEmail(email: string): void {
		const got = this.security.normalizeEmail(email);
		if(got === this.security.normalizeEmail(SUPERVENDOR_ADMIN_EMAIL)) {
			return;
		}
		const local = this.readLocalExperienceAdminEmail();
		if(local && got === this.security.normalizeEmail(local)) {
			return;
		}
		throw new ForbiddenException('Experience admin is reserved.');
	}

	/** Absolute path to `apps/web/src/data/experience` when writes are allowed. */
	resolveExperienceDir(): string {
		if(process.env.EXPERIENCE_JSON_DIR) {
			const dir = resolve(process.env.EXPERIENCE_JSON_DIR);
			if(!this.isTrustedLocalCheckout(dir)) {
				throw new ServiceUnavailableException(
					`EXPERIENCE_JSON_DIR is not a writable experience JSON checkout: ${dir}`,
				);
			}
			return dir;
		}
		if(this.requiresExplicitExperienceDir()) {
			throw new ServiceUnavailableException(WRITE_UNAVAILABLE);
		}
		for(const candidate of this.localCandidates()) {
			if(this.isTrustedLocalCheckout(candidate)) {
				return candidate;
			}
		}
		throw new ServiceUnavailableException(WRITE_UNAVAILABLE);
	}

	readStatus(): ExperienceAdminStatus {
		try {
			const dir = this.resolveExperienceDir();
			const writable = this.isWritableDir(dir) || this.parentWritable(dir);
			return {
				dir,
				writable,
				reason: writable
					? null
					: `Cannot write under ${dir}`,
			};
		}
		catch(error) {
			const reason = error instanceof Error
				? error.message
				: WRITE_UNAVAILABLE;
			return {
				dir: process.env.EXPERIENCE_JSON_DIR
					? resolve(process.env.EXPERIENCE_JSON_DIR)
					: '',
				writable: false,
				reason,
			};
		}
	}

	save(dto: SaveExperienceDto): { written: string[] } {
		const dir = this.resolveExperienceDir();
		mkdirSync(dir, { recursive: true });
		if(!this.isWritableDir(dir)) {
			throw new ServiceUnavailableException(
				`Cannot write experience JSON under ${dir}.`,
			);
		}

		this.assertUniqueForSlugs(dto.forTargets.targets.map((t) => t.slug));
		this.assertLeafOnlyTags(dto.roles);

		const rolesPath = join(dir, ROLES_FILE);
		const skillTagsPath = join(dir, SKILL_TAGS_FILE);
		const homepagePath = join(dir, HOMEPAGE_FILE);
		const forTargetsPath = join(dir, FOR_TARGETS_FILE);

		writeFileSync(
			rolesPath,
			`${JSON.stringify(dto.roles, null, '\t')}\n`,
			'utf8',
		);
		writeFileSync(
			skillTagsPath,
			`${JSON.stringify(dto.skillTags, null, '\t')}\n`,
			'utf8',
		);
		writeFileSync(
			homepagePath,
			`${JSON.stringify(dto.homepage, null, '\t')}\n`,
			'utf8',
		);
		writeFileSync(
			forTargetsPath,
			`${JSON.stringify(dto.forTargets, null, '\t')}\n`,
			'utf8',
		);
		return {
			written: [rolesPath, skillTagsPath, homepagePath, forTargetsPath],
		};
	}

	/** Tags belong only on leaves: a role with highlights, or a highlight with details, must not carry `tags`. */
	assertLeafOnlyTags(
		roles: Array<{
			id: string;
			tags?: string[];
			highlights: Array<{
				id: string;
				tags?: string[];
				details?: Array<{ tags?: string[] }> | null;
			}>;
		}>,
	): void {
		const paths: string[] = [];
		for(const role of roles) {
			if(role.highlights.length > 0 && role.tags !== undefined) {
				paths.push(`role:${role.id}`);
			}
			for(const highlight of role.highlights) {
				const details = highlight.details ?? [];
				if(
					details.length > 0
					&& highlight.tags !== undefined
				) {
					paths.push(`highlight:${highlight.id}`);
				}
			}
		}
		if(paths.length > 0) {
			throw new BadRequestException(
				`Tags belong only on leaves: ${paths.join(', ')}`,
			);
		}
	}

	private assertUniqueForSlugs(slugs: string[]): void {
		const seen = new Set<string>();
		for(const slug of slugs) {
			if(!FOR_SLUG_PATTERN.test(slug)) {
				throw new BadRequestException(
					`Invalid /for/ slug: ${slug}`,
				);
			}
			const key = slug.toLowerCase();
			if(seen.has(key)) {
				throw new BadRequestException(
					`Duplicate /for/ slug: ${slug}`,
				);
			}
			seen.add(key);
		}
	}

	/**
	 * Local-only experience admin email from a gitignored file.
	 * Production ignores the file even if it is present.
	 */
	readLocalExperienceAdminEmail(): string | null {
		if(process.env.NODE_ENV === 'production') {
			return null;
		}
		for(const file of this.localExperienceAdminFileCandidates()) {
			if(!existsSync(file)) {
				continue;
			}
			try {
				const parsed = JSON.parse(readFileSync(file, 'utf8')) as {
					email?: unknown;
				};
				if(typeof parsed.email !== 'string') {
					continue;
				}
				const email = parsed.email.trim();
				if(email.length === 0) {
					continue;
				}
				return email;
			}
			catch {
				continue;
			}
		}
		return null;
	}

	private localExperienceAdminFileCandidates(): string[] {
		const override = process.env.EXPERIENCE_LOCAL_ADMIN_FILE?.trim();
		if(override) {
			return [resolve(override)];
		}
		return [
			join('/app', LOCAL_EXPERIENCE_ADMIN_FILE),
			join(process.cwd(), LOCAL_EXPERIENCE_ADMIN_FILE),
			join(process.cwd(), '../../', LOCAL_EXPERIENCE_ADMIN_FILE),
		];
	}

	/**
	 * Production always requires EXPERIENCE_JSON_DIR.
	 * Local Docker (/.dockerenv + NODE_ENV!=production) may auto-resolve a
	 * trusted bind-mounted checkout; image trees without a writable mount fail
	 * the trusted check.
	 */
	private requiresExplicitExperienceDir(): boolean {
		return process.env.NODE_ENV === 'production';
	}

	private localCandidates(): string[] {
		return [
			DOCKER_BIND_EXPERIENCE_DIR,
			join(process.cwd(), 'apps/web/src/data/experience'),
			join(process.cwd(), '../web/src/data/experience'),
			join(process.cwd(), '../../apps/web/src/data/experience'),
		];
	}

	/**
	 * Local / bind-mount only when the committed SSOT already exists and the
	 * tree is writable — never a bare read-only image copy.
	 */
	private isTrustedLocalCheckout(dir: string): boolean {
		if(!existsSync(join(dir, ROLES_FILE))) {
			return false;
		}
		if(!existsSync(join(dir, SKILL_TAGS_FILE))) {
			return false;
		}
		return this.isWritableDir(dir) || this.parentWritable(dir);
	}

	private isWritableDir(dir: string): boolean {
		try {
			accessSync(dir, constants.W_OK | constants.R_OK);
			return true;
		}
		catch {
			return false;
		}
	}

	private parentWritable(dir: string): boolean {
		try {
			accessSync(dirname(dir), constants.W_OK);
			return true;
		}
		catch {
			return false;
		}
	}
}
