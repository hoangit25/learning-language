import { Controller, Get, Param, ParseUUIDPipe, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CONSTANTS } from '@polyglot/shared-config';

import type { PaginatedResult } from '../../common/pagination/pagination';
import { PaginationQueryDto } from '../../common/pagination/pagination-query.dto';
import { AccessTokenGuard } from '../auth/access-token.guard';
import { CurrentUserId } from '../auth/current-user-id.decorator';
import { PermissionsGuard } from '../authorization/permissions.guard';
import { RequirePermissions } from '../authorization/require-permissions.decorator';

import type { EnrollmentResult, MyEnrollment } from './enrollment.types';
import { EnrollmentsService } from './enrollments.service';

/**
 * Learner enrollment surface (P4-03). Everything is scoped to the bearer identity, so one learner can
 * never read or create another learner's enrollment.
 */
@ApiTags('enrollments')
@ApiBearerAuth()
@Controller()
@UseGuards(AccessTokenGuard, PermissionsGuard)
export class EnrollmentsController {
  constructor(private readonly enrollmentsService: EnrollmentsService) {}

  @Post('courses/:courseId/enroll')
  @RequirePermissions(CONSTANTS.PERMISSIONS.COURSE_READ_PUBLISHED)
  @ApiOperation({ summary: 'Enroll the caller in a published course (idempotent)' })
  enroll(
    @CurrentUserId() userId: string,
    @Param('courseId', new ParseUUIDPipe()) courseId: string
  ): Promise<EnrollmentResult> {
    return this.enrollmentsService.enroll(userId, courseId);
  }

  @Get('me/enrollments')
  @RequirePermissions(CONSTANTS.PERMISSIONS.COURSE_READ_PUBLISHED)
  @ApiOperation({ summary: 'List the caller enrollments (paginated)' })
  listMine(
    @CurrentUserId() userId: string,
    @Query() query: PaginationQueryDto
  ): Promise<PaginatedResult<MyEnrollment>> {
    return this.enrollmentsService.listMine(userId, query);
  }
}
