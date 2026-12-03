import {
	ForbiddenException,
	Injectable,
	ServiceUnavailableException,
} from '@nestjs/common';
import { accessSync, constants, existsSync, mkdirSync, writeFileSync } from 'fs';
import { dirname, join, resolve } from 'path';
import { SUPERVENDOR_ADMIN_EMAIL } from '../catalog/ensure-supervendor';
import { SecurityService } from '../auth/security/security.service';
import type { SaveExperienceDto } from './dto/save-experience.dto';

const ROLES_FILE = 'roles.json';
const SKILL_TAGS_FILE = 'skill-tags.json';

const WRITE_UNAVAILABLE =
	'Experience JSON write unavailable. Set EXPERIENCE_JSON_DIR to a writable checkout path (apps/web/src/data/experience). Docker/production never auto-write image-bundled trees.';

@Injectable()
export class ExperienceAdminService {
	constructor(private readonly security: SecurityService) {}

	assertAdminEmail(email: string): void {
		const want = this.security.normalizeEmail(SUPERVENDOR_ADMIN_EMAIL);
		const got = this.security.normalizeEmail(email);
		if(got !== want) {
			throw new ForbiddenException('Experience admin is reserved.');
		}
	}

	/** Absolute path to `apps/web/src/data/experience` when writes are allowed. */
	resolveExperienceDir(): string {
		if(process.env.EXPERIENCE_JSON_DIR) {
			return resolve(process.env.EXPERIENCE_JSON_DIR);
		}
		if(this.requiresExplicitExperienceDir()) {
			throw new ServiceUnavailableException(WRITE_UNAVAILABLE);
		}
		const candidates = [
			join(process.cwd(), 'apps/web/src/data/experience'),
			join(process.cwd(), '../web/src/data/experience'),
			join(process.cwd(), '../../apps/web/src/data/experience'),
		];
		for(const candidate of candidates) {
			if(this.isTrustedLocalCheckout(candidate)) {
				return candidate;
			}
		}
		throw new ServiceUnavailableException(WRITE_UNAVAILABLE);
	}

	readStatus(): { dir: string; writable: boolean } {
		try {
			const dir = this.resolveExperienceDir();
			return {
				dir,
				writable: this.isWritableDir(dir) || this.parentWritable(dir),
			};
		}
		catch {
			return { dir: '', writable: false };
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

		const rolesPath = join(dir, ROLES_FILE);
		const skillTagsPath = join(dir, SKILL_TAGS_FILE);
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
		return { written: [rolesPath, skillTagsPath] };
	}

	/** Docker / production must set EXPERIENCE_JSON_DIR explicitly. */
	private requiresExplicitExperienceDir(): boolean {
		if(process.env.NODE_ENV === 'production') {
			return true;
		}
		if(existsSync('/.dockerenv')) {
			return true;
		}
		return false;
	}

	/**
	 * Local auto-resolve only when the committed SSOT already exists under a
	 * monorepo-shaped path — never a bare container image tree.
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
