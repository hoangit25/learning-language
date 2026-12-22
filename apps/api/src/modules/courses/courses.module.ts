import { Module } from '@nestjs/common';

import { PrismaModule } from '../../prisma/prisma.module';
import { AuthorizationModule } from '../authorization/authorization.module';

import { CoursesController } from './courses.controller';
import { CoursesRepository } from './courses.repository';
import { CoursesService } from './courses.service';

@Module({
  imports: [PrismaModule, AuthorizationModule],
  controllers: [CoursesController],
  providers: [CoursesRepository, CoursesService],
})
export class CoursesModule {}
