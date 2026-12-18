import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import type { PaginatedResult } from '../../common/pagination/pagination';
import { PaginationQueryDto } from '../../common/pagination/pagination-query.dto';

import type { PublicFramework, PublicFrameworkWithLevels } from './framework.types';
import { FrameworksService } from './frameworks.service';

@ApiTags('frameworks')
@Controller('languages/:languageId/frameworks')
export class LanguageFrameworksController {
  constructor(private readonly frameworksService: FrameworksService) {}

  @Get()
  @ApiOperation({ summary: 'List active frameworks of a language (paginated)' })
  list(
    @Param('languageId', new ParseUUIDPipe()) languageId: string,
    @Query() query: PaginationQueryDto
  ): Promise<PaginatedResult<PublicFramework>> {
    return this.frameworksService.listByLanguage(languageId, query);
  }
}

@ApiTags('frameworks')
@Controller('frameworks')
export class FrameworksController {
  constructor(private readonly frameworksService: FrameworksService) {}

  @Get(':id/levels')
  @ApiOperation({ summary: 'Read a framework with its versions and active levels' })
  levels(@Param('id', new ParseUUIDPipe()) id: string): Promise<PublicFrameworkWithLevels> {
    return this.frameworksService.getWithLevels(id);
  }
}
