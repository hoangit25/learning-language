import { Controller, Get, Param, ParseUUIDPipe, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CONSTANTS } from '@polyglot/shared-config';

import { AccessTokenGuard } from '../auth/access-token.guard';
import { CurrentUserId } from '../auth/current-user-id.decorator';
import { PermissionsGuard } from '../authorization/permissions.guard';
import { RequirePermissions } from '../authorization/require-permissions.decorator';

import type { LessonGrammarList, LessonPlayer, LessonVocabularyList } from './lesson-player.types';
import { LessonsService } from './lessons.service';

/**
 * Learner lesson player (P4-04) with its vocabulary (P4-05) and grammar (P4-06) study lists. Content is
 * served from the immutable published snapshot and only to an enrolled learner whose access is `full`
 * (DEC-029); the guarded authoring surface is under `admin`.
 */
@ApiTags('lessons')
@ApiBearerAuth()
@Controller('lessons')
@UseGuards(AccessTokenGuard, PermissionsGuard)
export class LessonsPlayerController {
  constructor(private readonly lessonsService: LessonsService) {}

  @Get(':id')
  @RequirePermissions(CONSTANTS.PERMISSIONS.COURSE_READ_PUBLISHED)
  @ApiOperation({ summary: 'Read a published lesson for an enrolled learner' })
  getById(
    @CurrentUserId() userId: string,
    @Param('id', new ParseUUIDPipe()) id: string
  ): Promise<LessonPlayer> {
    return this.lessonsService.getForLearner(id, userId);
  }

  @Get(':id/vocabulary')
  @RequirePermissions(CONSTANTS.PERMISSIONS.COURSE_READ_PUBLISHED)
  @ApiOperation({ summary: 'Read the vocabulary study list of a published lesson' })
  getVocabulary(
    @CurrentUserId() userId: string,
    @Param('id', new ParseUUIDPipe()) id: string
  ): Promise<LessonVocabularyList> {
    return this.lessonsService.listVocabularyForLearner(id, userId);
  }

  @Get(':id/grammar')
  @RequirePermissions(CONSTANTS.PERMISSIONS.COURSE_READ_PUBLISHED)
  @ApiOperation({ summary: 'Read the grammar study list of a published lesson' })
  getGrammar(
    @CurrentUserId() userId: string,
    @Param('id', new ParseUUIDPipe()) id: string
  ): Promise<LessonGrammarList> {
    return this.lessonsService.listGrammarForLearner(id, userId);
  }
}
