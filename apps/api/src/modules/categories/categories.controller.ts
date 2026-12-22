import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { CategoriesService } from './categories.service';
import type { CategoryNode } from './category.types';

/** Public category tree for one language (bounded reference data, not paginated). */
@ApiTags('categories')
@Controller('languages/:languageId/categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Get()
  @ApiOperation({ summary: 'Read the active category tree of a language' })
  tree(@Param('languageId', new ParseUUIDPipe()) languageId: string): Promise<CategoryNode[]> {
    return this.categoriesService.tree(languageId);
  }
}
