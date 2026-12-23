import { Body, Controller, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CONSTANTS } from '@polyglot/shared-config';

import { AccessTokenGuard } from '../auth/access-token.guard';
import { PermissionsGuard } from '../authorization/permissions.guard';
import { RequirePermissions } from '../authorization/require-permissions.decorator';

import { CreateLessonDto, UpdateLessonDto } from './dto/lesson.dto';
import type { LessonRecord } from './lesson.types';
import { LessonsService } from './lessons.service';

@ApiTags('admin-lessons')
@ApiBearerAuth()
@Controller('admin')
@UseGuards(AccessTokenGuard, PermissionsGuard)
export class LessonsController {
  constructor(private readonly lessonsService: LessonsService) {}

  @Post('modules/:moduleId/lessons')
  @RequirePermissions(CONSTANTS.PERMISSIONS.CONTENT_CREATE)
  @ApiOperation({ summary: 'Add a lesson to a module of a DRAFT course' })
  create(
    @Param('moduleId', new ParseUUIDPipe()) moduleId: string,
    @Body() dto: CreateLessonDto
  ): Promise<LessonRecord> {
    return this.lessonsService.create(moduleId, dto);
  }

  @Patch('lessons/:id')
  @RequirePermissions(CONSTANTS.PERMISSIONS.CONTENT_UPDATE)
  @ApiOperation({ summary: 'Update a lesson of a DRAFT course' })
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateLessonDto
  ): Promise<LessonRecord> {
    return this.lessonsService.update(id, dto);
  }
}
