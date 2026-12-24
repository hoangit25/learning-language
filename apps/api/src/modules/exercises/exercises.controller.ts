import { Body, Controller, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CONSTANTS } from '@polyglot/shared-config';

import { AccessTokenGuard } from '../auth/access-token.guard';
import { PermissionsGuard } from '../authorization/permissions.guard';
import { RequirePermissions } from '../authorization/require-permissions.decorator';

import { CreateExerciseDto, UpdateExerciseDto } from './dto/exercise.dto';
import type { ExerciseRecord } from './exercise.types';
import { ExercisesService } from './exercises.service';

@ApiTags('admin-exercises')
@ApiBearerAuth()
@Controller('admin')
@UseGuards(AccessTokenGuard, PermissionsGuard)
export class ExercisesController {
  constructor(private readonly exercisesService: ExercisesService) {}

  @Post('lessons/:lessonId/exercises')
  @RequirePermissions(CONSTANTS.PERMISSIONS.CONTENT_CREATE)
  @ApiOperation({ summary: 'Add an exercise to a lesson of a DRAFT course' })
  create(
    @Param('lessonId', new ParseUUIDPipe()) lessonId: string,
    @Body() dto: CreateExerciseDto
  ): Promise<ExerciseRecord> {
    return this.exercisesService.create(lessonId, dto);
  }

  @Patch('exercises/:id')
  @RequirePermissions(CONSTANTS.PERMISSIONS.CONTENT_UPDATE)
  @ApiOperation({ summary: 'Update an exercise of a DRAFT course' })
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateExerciseDto
  ): Promise<ExerciseRecord> {
    return this.exercisesService.update(id, dto);
  }
}
