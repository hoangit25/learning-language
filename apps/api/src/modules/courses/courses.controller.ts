import { Body, Controller, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CONSTANTS } from '@polyglot/shared-config';

import { AccessTokenGuard } from '../auth/access-token.guard';
import { CurrentUserId } from '../auth/current-user-id.decorator';
import { PermissionsGuard } from '../authorization/permissions.guard';
import { RequirePermissions } from '../authorization/require-permissions.decorator';

import type { CourseRecord } from './course.types';
import { CoursesService } from './courses.service';
import { CreateCourseDto, UpdateCourseDto } from './dto/course.dto';

/** Guarded course authoring (P3-04). Publication workflow is P3-10/P3-11. */
@ApiTags('admin-courses')
@ApiBearerAuth()
@Controller('admin/courses')
@UseGuards(AccessTokenGuard, PermissionsGuard)
export class CoursesController {
  constructor(private readonly coursesService: CoursesService) {}

  @Post()
  @RequirePermissions(CONSTANTS.PERMISSIONS.COURSE_CREATE)
  @ApiOperation({ summary: 'Create a DRAFT course' })
  create(@CurrentUserId() userId: string, @Body() dto: CreateCourseDto): Promise<CourseRecord> {
    return this.coursesService.create(dto, userId);
  }

  @Patch(':id')
  @RequirePermissions(CONSTANTS.PERMISSIONS.COURSE_UPDATE)
  @ApiOperation({ summary: 'Update a DRAFT course' })
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateCourseDto
  ): Promise<CourseRecord> {
    return this.coursesService.update(id, dto);
  }
}
