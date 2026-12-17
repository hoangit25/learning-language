import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import type { PaginatedResult } from '../../common/pagination/pagination';
import { PaginationQueryDto } from '../../common/pagination/pagination-query.dto';

import type { PublicLanguage } from './language.types';
import { LanguagesService } from './languages.service';

/** Public language catalogue; drafts/reference changes are managed outside the app for now. */
@ApiTags('languages')
@Controller('languages')
export class LanguagesController {
  constructor(private readonly languagesService: LanguagesService) {}

  @Get()
  @ApiOperation({ summary: 'List active languages (paginated)' })
  list(@Query() query: PaginationQueryDto): Promise<PaginatedResult<PublicLanguage>> {
    return this.languagesService.list(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Read one active language by id' })
  getById(@Param('id', new ParseUUIDPipe()) id: string): Promise<PublicLanguage> {
    return this.languagesService.getById(id);
  }
}
