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

import { CreateGrammarDto, UpdateGrammarDto } from './dto/grammar.dto';
import { AttachLessonGrammarDto } from './dto/lesson-grammar.dto';
import { GrammarService } from './grammar.service';
import type { GrammarRecord, LessonGrammarLinkRecord } from './grammar.types';

@ApiTags('admin-grammar')
@ApiBearerAuth()
@Controller('admin')
@UseGuards(AccessTokenGuard, PermissionsGuard)
export class GrammarController {
  constructor(private readonly grammarService: GrammarService) {}

  @Post('grammar')
  @RequirePermissions(CONSTANTS.PERMISSIONS.CONTENT_CREATE)
  @ApiOperation({ summary: 'Create a grammar point' })
  create(@Body() dto: CreateGrammarDto): Promise<GrammarRecord> {
    return this.grammarService.create(dto);
  }

  @Patch('grammar/:id')
  @RequirePermissions(CONSTANTS.PERMISSIONS.CONTENT_UPDATE)
  @ApiOperation({ summary: 'Update a grammar point' })
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateGrammarDto
  ): Promise<GrammarRecord> {
    return this.grammarService.update(id, dto);
  }

  @Post('lessons/:lessonId/grammar')
  @RequirePermissions(CONSTANTS.PERMISSIONS.CONTENT_UPDATE)
  @ApiOperation({ summary: 'Attach a grammar point to a lesson of a DRAFT course' })
  attachToLesson(
    @Param('lessonId', new ParseUUIDPipe()) lessonId: string,
    @Body() dto: AttachLessonGrammarDto
  ): Promise<LessonGrammarLinkRecord> {
    return this.grammarService.attachToLesson(lessonId, dto);
  }

  @Delete('lessons/:lessonId/grammar/:grammarPointId')
  @RequirePermissions(CONSTANTS.PERMISSIONS.CONTENT_UPDATE)
  @ApiOperation({ summary: 'Detach a grammar point from a lesson of a DRAFT course' })
  detachFromLesson(
    @Param('lessonId', new ParseUUIDPipe()) lessonId: string,
    @Param('grammarPointId', new ParseUUIDPipe()) grammarPointId: string
  ): Promise<{ removed: true }> {
    return this.grammarService.detachFromLesson(lessonId, grammarPointId);
  }
}
