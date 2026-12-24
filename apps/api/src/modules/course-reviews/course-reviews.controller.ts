import { Body, Controller, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CONSTANTS } from '@polyglot/shared-config';

import { AccessTokenGuard } from '../auth/access-token.guard';
import { CurrentUserId } from '../auth/current-user-id.decorator';
import { PermissionsGuard } from '../authorization/permissions.guard';
import { RequirePermissions } from '../authorization/require-permissions.decorator';
import type { CourseRecord } from '../courses/course.types';

import type { ReviewedCourse } from './course-reviews.repository';
import { CourseReviewsService } from './course-reviews.service';
import { ReviewCourseDto } from './dto/review.dto';

@ApiTags('admin-course-reviews')
@ApiBearerAuth()
@Controller('admin/courses')
@UseGuards(AccessTokenGuard, PermissionsGuard)
export class CourseReviewsController {
  constructor(private readonly reviewsService: CourseReviewsService) {}

  @Post(':id/submit-review')
  @RequirePermissions(CONSTANTS.PERMISSIONS.CONTENT_SUBMIT_REVIEW)
  @ApiOperation({ summary: 'Submit a DRAFT course for review (author only)' })
  submit(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUserId() userId: string
  ): Promise<CourseRecord> {
    return this.reviewsService.submit(id, userId);
  }

  @Post(':id/review')
  @RequirePermissions(CONSTANTS.PERMISSIONS.CONTENT_REVIEW)
  @ApiOperation({ summary: 'Approve or reject a course under review (not the author)' })
  review(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUserId() reviewerId: string,
    @Body() dto: ReviewCourseDto
  ): Promise<ReviewedCourse> {
    return this.reviewsService.review(id, reviewerId, dto);
  }
}
