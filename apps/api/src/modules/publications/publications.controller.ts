import { Controller, Get, Param, ParseUUIDPipe, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CONSTANTS } from '@polyglot/shared-config';

import type { PaginatedResult } from '../../common/pagination/pagination';
import { PaginationQueryDto } from '../../common/pagination/pagination-query.dto';
import { AccessTokenGuard } from '../auth/access-token.guard';
import { CurrentUserId } from '../auth/current-user-id.decorator';
import { PermissionsGuard } from '../authorization/permissions.guard';
import { RequirePermissions } from '../authorization/require-permissions.decorator';
import type { CourseRecord } from '../courses/course.types';

import type { LessonVersionRecord, PublicationRecord } from './publication.types';
import { PublicationsService } from './publications.service';

@ApiTags('admin-publications')
@ApiBearerAuth()
@Controller('admin')
@UseGuards(AccessTokenGuard, PermissionsGuard)
export class PublicationsController {
  constructor(private readonly publicationsService: PublicationsService) {}

  @Post('courses/:id/publish')
  @RequirePermissions(CONSTANTS.PERMISSIONS.CONTENT_PUBLISH)
  @ApiOperation({ summary: 'Publish an APPROVED course and snapshot its lessons' })
  publish(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUserId() publisherId: string
  ): Promise<CourseRecord> {
    return this.publicationsService.publish(id, publisherId);
  }

  @Get('courses/:id/publications')
  @RequirePermissions(CONSTANTS.PERMISSIONS.COURSE_READ_ANY)
  @ApiOperation({ summary: 'List the publication history of a course' })
  publications(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Query() query: PaginationQueryDto
  ): Promise<PaginatedResult<PublicationRecord>> {
    return this.publicationsService.listPublications(id, query);
  }

  @Get('lessons/:id/versions')
  @RequirePermissions(CONSTANTS.PERMISSIONS.COURSE_READ_ANY)
  @ApiOperation({ summary: 'List the published snapshots of a lesson' })
  versions(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Query() query: PaginationQueryDto
  ): Promise<PaginatedResult<LessonVersionRecord>> {
    return this.publicationsService.listLessonVersions(id, query);
  }
}
