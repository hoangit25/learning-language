import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import type { PaginatedResult } from '../../common/pagination/pagination';

import type { PublicCourseCard } from './course.types';
import { CoursesService } from './courses.service';
import { CourseCatalogueQueryDto } from './dto/course-catalogue-query.dto';

/**
 * Public published-course catalogue (P4-01). DRAFT, IN_REVIEW, APPROVED and ARCHIVED courses never
 * appear here; the guarded authoring surface lives in `admin/courses`.
 */
@ApiTags('courses')
@Controller('courses')
export class CourseCatalogueController {
  constructor(private readonly coursesService: CoursesService) {}

  @Get()
  @ApiOperation({ summary: 'List published courses (paginated, filterable)' })
  list(@Query() query: CourseCatalogueQueryDto): Promise<PaginatedResult<PublicCourseCard>> {
    return this.coursesService.listPublished(query);
  }
}
