import { Body, Controller, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CONSTANTS } from '@polyglot/shared-config';

import { AccessTokenGuard } from '../auth/access-token.guard';
import { PermissionsGuard } from '../authorization/permissions.guard';
import { RequirePermissions } from '../authorization/require-permissions.decorator';

import { CreateVocabularyDto, UpdateVocabularyDto } from './dto/vocabulary.dto';
import { VocabularyService } from './vocabulary.service';
import type { VocabularyRecord } from './vocabulary.types';

@ApiTags('admin-vocabulary')
@ApiBearerAuth()
@Controller('admin/vocabulary')
@UseGuards(AccessTokenGuard, PermissionsGuard)
export class VocabularyController {
  constructor(private readonly vocabularyService: VocabularyService) {}

  @Post()
  @RequirePermissions(CONSTANTS.PERMISSIONS.CONTENT_CREATE)
  @ApiOperation({ summary: 'Create a vocabulary entry with translations' })
  create(@Body() dto: CreateVocabularyDto): Promise<VocabularyRecord> {
    return this.vocabularyService.create(dto);
  }

  @Patch(':id')
  @RequirePermissions(CONSTANTS.PERMISSIONS.CONTENT_UPDATE)
  @ApiOperation({ summary: 'Update a vocabulary entry; translations are replaced when sent' })
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateVocabularyDto
  ): Promise<VocabularyRecord> {
    return this.vocabularyService.update(id, dto);
  }
}
