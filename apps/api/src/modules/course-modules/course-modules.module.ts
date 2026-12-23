import { Module } from '@nestjs/common';

import { PrismaModule } from '../../prisma/prisma.module';
import { AuthorizationModule } from '../authorization/authorization.module';

import { CourseModulesController } from './course-modules.controller';
import { CourseModulesRepository } from './course-modules.repository';
import { CourseModulesService } from './course-modules.service';

@Module({
  imports: [PrismaModule, AuthorizationModule],
  controllers: [CourseModulesController],
  providers: [CourseModulesRepository, CourseModulesService],
})
export class CourseModulesModule {}
