import {
	Body,
	Controller,
	Get,
	Put,
	Req,
	UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { SaveExperienceDto } from './dto/save-experience.dto';
import { ExperienceAdminService } from './experience-admin.service';

type AuthedRequest = Request & { user: { id: string; email: string } };

@ApiTags('experience-admin')
@Controller('experience-admin')
@UseGuards(JwtAuthGuard)
export class ExperienceAdminController {
	constructor(private readonly experienceAdmin: ExperienceAdminService) {}

	@Get('status')
	status(@Req() req: AuthedRequest) {
		this.experienceAdmin.assertAdminEmail(req.user.email);
		return this.experienceAdmin.readStatus();
	}

	@Put()
	@Throttle({ default: { limit: 20, ttl: 60_000 } })
	save(@Req() req: AuthedRequest, @Body() dto: SaveExperienceDto) {
		this.experienceAdmin.assertAdminEmail(req.user.email);
		return this.experienceAdmin.save(dto);
	}
}
