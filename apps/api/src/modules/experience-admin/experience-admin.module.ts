import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ExperienceAdminController } from './experience-admin.controller';
import { ExperienceAdminService } from './experience-admin.service';

@Module({
	imports: [AuthModule],
	controllers: [ExperienceAdminController],
	providers: [ExperienceAdminService, JwtAuthGuard],
})
export class ExperienceAdminModule {}
