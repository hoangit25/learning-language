import { Module } from '@nestjs/common';

import { PrismaModule } from '../../prisma/prisma.module';
import { AuthorizationModule } from '../authorization/authorization.module';

import { CourseReviewsController } from './course-reviews.controller';
import { CourseReviewsRepository } from './course-reviews.repository';
import { CourseReviewsService } from './course-reviews.service';

@Module({
  imports: [PrismaModule, AuthorizationModule],
  controllers: [CourseReviewsController],
  providers: [CourseReviewsRepository, CourseReviewsService],
})
export class CourseReviewsModule {}
