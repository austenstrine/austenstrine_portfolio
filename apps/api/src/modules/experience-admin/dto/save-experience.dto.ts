import { Type } from 'class-transformer';
import {
	ArrayMinSize,
	IsArray,
	IsIn,
	IsObject,
	IsOptional,
	IsString,
	Matches,
	ValidateIf,
	ValidateNested,
} from 'class-validator';

const EXPERIENCE_KINDS = ['software', 'non-software'] as const;
const EXPERIENCE_CATEGORIES = [
	'professional',
	'education',
	'extracurricular',
] as const;

/** URL path segment for `/for/[slug]` — letters, digits, `. _ -`. */
const FOR_SLUG_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;

class ExperienceDetailDto {
	@IsString()
	id!: string;

	@IsOptional()
	@ValidateIf((_, value) => value !== null)
	@IsString()
	text?: string | null;

	@IsOptional()
	@IsArray()
	@IsString({ each: true })
	tags?: string[];
}

class ExperienceHighlightDto {
	@IsString()
	id!: string;

	@IsString()
	summary!: string;

	@IsOptional()
	@ValidateIf((_, value) => value !== null)
	@IsArray()
	@ValidateNested({ each: true })
	@Type(() => ExperienceDetailDto)
	details?: ExperienceDetailDto[] | null;

	@IsOptional()
	@IsArray()
	@IsString({ each: true })
	tags?: string[];
}

class ExperienceRoleDto {
	@IsString()
	id!: string;

	@IsIn(EXPERIENCE_KINDS)
	kind!: (typeof EXPERIENCE_KINDS)[number];

	@IsIn(EXPERIENCE_CATEGORIES)
	category!: (typeof EXPERIENCE_CATEGORIES)[number];

	@IsString()
	title!: string;

	@IsString()
	organization!: string;

	@IsOptional()
	@IsString()
	dates?: string;

	@IsOptional()
	@IsString()
	location?: string;

	@IsOptional()
	@IsArray()
	@IsString({ each: true })
	tags?: string[];

	@IsArray()
	@ValidateNested({ each: true })
	@Type(() => ExperienceHighlightDto)
	highlights!: ExperienceHighlightDto[];
}

class SkillTagDto {
	@IsString()
	id!: string;

	@IsString()
	label!: string;

	@IsOptional()
	@IsString()
	category?: string;
}

class SkillTagsFileDto {
	@IsArray()
	@IsString({ each: true })
	categories!: string[];

	@IsArray()
	@ArrayMinSize(1)
	@ValidateNested({ each: true })
	@Type(() => SkillTagDto)
	tags!: SkillTagDto[];
}

class HomepageTailorDto {
	@IsString()
	headline!: string;

	@IsString()
	blurb!: string;

	@IsArray()
	@IsString({ each: true })
	skillSet!: string[];

	@IsArray()
	@IsString({ each: true })
	preExpandHighlightIds!: string[];
}

class ForTargetDto {
	@IsString()
	@Matches(FOR_SLUG_PATTERN)
	slug!: string;

	@IsString()
	headline!: string;

	@IsString()
	blurb!: string;

	@IsArray()
	@IsString({ each: true })
	skillSet!: string[];

	@IsOptional()
	@IsArray()
	@IsString({ each: true })
	preExpandHighlightIds?: string[];
}

class ForTargetsFileDto {
	@IsArray()
	@ValidateNested({ each: true })
	@Type(() => ForTargetDto)
	targets!: ForTargetDto[];
}

export class SaveExperienceDto {
	@IsArray()
	@ArrayMinSize(1)
	@ValidateNested({ each: true })
	@Type(() => ExperienceRoleDto)
	roles!: ExperienceRoleDto[];

	@IsObject()
	@ValidateNested()
	@Type(() => SkillTagsFileDto)
	skillTags!: SkillTagsFileDto;

	@IsObject()
	@ValidateNested()
	@Type(() => HomepageTailorDto)
	homepage!: HomepageTailorDto;

	@IsObject()
	@ValidateNested()
	@Type(() => ForTargetsFileDto)
	forTargets!: ForTargetsFileDto;
}
