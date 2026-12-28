import {
  Body,
  Controller,
  Delete,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CONSTANTS } from '@polyglot/shared-config';

import { AccessTokenGuard } from '../auth/access-token.guard';
import { PermissionsGuard } from '../authorization/permissions.guard';
import { RequirePermissions } from '../authorization/require-permissions.decorator';

import { AttachLessonVocabularyDto } from './dto/lesson-vocabulary.dto';
import { CreateVocabularyDto, UpdateVocabularyDto } from './dto/vocabulary.dto';
import { VocabularyService } from './vocabulary.service';
import type { LessonVocabularyLinkRecord, VocabularyRecord } from './vocabulary.types';

@ApiTags('admin-vocabulary')
@ApiBearerAuth()
@Controller('admin')
@UseGuards(AccessTokenGuard, PermissionsGuard)
export class VocabularyController {
  constructor(private readonly vocabularyService: VocabularyService) {}

  @Post('vocabulary')
  @RequirePermissions(CONSTANTS.PERMISSIONS.CONTENT_CREATE)
  @ApiOperation({ summary: 'Create a vocabulary entry with translations' })
  create(@Body() dto: CreateVocabularyDto): Promise<VocabularyRecord> {
    return this.vocabularyService.create(dto);
  }

  @Patch('vocabulary/:id')
  @RequirePermissions(CONSTANTS.PERMISSIONS.CONTENT_UPDATE)
  @ApiOperation({ summary: 'Update a vocabulary entry; translations are replaced when sent' })
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateVocabularyDto
  ): Promise<VocabularyRecord> {
    return this.vocabularyService.update(id, dto);
  }

  @Post('lessons/:lessonId/vocabulary')
  @RequirePermissions(CONSTANTS.PERMISSIONS.CONTENT_UPDATE)
  @ApiOperation({ summary: 'Attach a vocabulary entry to a lesson of a DRAFT course' })
  attachToLesson(
    @Param('lessonId', new ParseUUIDPipe()) lessonId: string,
    @Body() dto: AttachLessonVocabularyDto
  ): Promise<LessonVocabularyLinkRecord> {
    return this.vocabularyService.attachToLesson(lessonId, dto);
  }

  @Delete('lessons/:lessonId/vocabulary/:vocabularyId')
  @RequirePermissions(CONSTANTS.PERMISSIONS.CONTENT_UPDATE)
  @ApiOperation({ summary: 'Detach a vocabulary entry from a lesson of a DRAFT course' })
  detachFromLesson(
    @Param('lessonId', new ParseUUIDPipe()) lessonId: string,
    @Param('vocabularyId', new ParseUUIDPipe()) vocabularyId: string
  ): Promise<{ removed: true }> {
    return this.vocabularyService.detachFromLesson(lessonId, vocabularyId);
  }
}
