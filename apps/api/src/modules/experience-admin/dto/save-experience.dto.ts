import { Type } from 'class-transformer';
import {
	ArrayMinSize,
	IsArray,
	IsIn,
	IsObject,
	IsOptional,
	IsString,
	ValidateNested,
} from 'class-validator';

const EXPERIENCE_KINDS = ['software', 'non-software'] as const;
const EXPERIENCE_CATEGORIES = [
	'professional',
	'education',
	'extracurricular',
] as const;

class ExperienceDetailDto {
	@IsString()
	id!: string;

	@IsString()
	text!: string;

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

	@IsArray()
	@ValidateNested({ each: true })
	@Type(() => ExperienceDetailDto)
	details!: ExperienceDetailDto[];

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
}
