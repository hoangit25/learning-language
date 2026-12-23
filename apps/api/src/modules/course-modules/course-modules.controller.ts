import { Body, Controller, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CONSTANTS } from '@polyglot/shared-config';

import { AccessTokenGuard } from '../auth/access-token.guard';
import { PermissionsGuard } from '../authorization/permissions.guard';
import { RequirePermissions } from '../authorization/require-permissions.decorator';

import { CourseModulesService } from './course-modules.service';
import { CreateModuleDto, UpdateModuleDto } from './dto/course-module.dto';
import type { CourseModuleRecord } from './module.types';

@ApiTags('admin-course-modules')
@ApiBearerAuth()
@Controller('admin')
@UseGuards(AccessTokenGuard, PermissionsGuard)
export class CourseModulesController {
  constructor(private readonly modulesService: CourseModulesService) {}

  @Post('courses/:courseId/modules')
  @RequirePermissions(CONSTANTS.PERMISSIONS.COURSE_UPDATE)
  @ApiOperation({ summary: 'Add a module to a DRAFT course' })
  create(
    @Param('courseId', new ParseUUIDPipe()) courseId: string,
    @Body() dto: CreateModuleDto
  ): Promise<CourseModuleRecord> {
    return this.modulesService.create(courseId, dto);
  }

  @Patch('modules/:id')
  @RequirePermissions(CONSTANTS.PERMISSIONS.COURSE_UPDATE)
  @ApiOperation({ summary: 'Update a module of a DRAFT course' })
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateModuleDto
  ): Promise<CourseModuleRecord> {
    return this.modulesService.update(id, dto);
  }
}
