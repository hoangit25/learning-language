import { Body, Controller, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CONSTANTS } from '@polyglot/shared-config';

import { AccessTokenGuard } from '../auth/access-token.guard';
import { PermissionsGuard } from '../authorization/permissions.guard';
import { RequirePermissions } from '../authorization/require-permissions.decorator';

import { CreateGrammarDto, UpdateGrammarDto } from './dto/grammar.dto';
import { GrammarService } from './grammar.service';
import type { GrammarRecord } from './grammar.types';

@ApiTags('admin-grammar')
@ApiBearerAuth()
@Controller('admin/grammar')
@UseGuards(AccessTokenGuard, PermissionsGuard)
export class GrammarController {
  constructor(private readonly grammarService: GrammarService) {}

  @Post()
  @RequirePermissions(CONSTANTS.PERMISSIONS.CONTENT_CREATE)
  @ApiOperation({ summary: 'Create a grammar point' })
  create(@Body() dto: CreateGrammarDto): Promise<GrammarRecord> {
    return this.grammarService.create(dto);
  }

  @Patch(':id')
  @RequirePermissions(CONSTANTS.PERMISSIONS.CONTENT_UPDATE)
  @ApiOperation({ summary: 'Update a grammar point' })
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateGrammarDto
  ): Promise<GrammarRecord> {
    return this.grammarService.update(id, dto);
  }
}
