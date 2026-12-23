import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';

import { AppException, ERROR_CODES } from '../../common/http/error-codes';

import { CourseModulesRepository } from './course-modules.repository';
import type { CreateModuleDto, UpdateModuleDto } from './dto/course-module.dto';
import type { CourseModuleRecord } from './module.types';

/** Module authoring (P3-05). Modules follow the parent course lifecycle (DEC-024). */
@Injectable()
export class CourseModulesService {
  constructor(private readonly modules: CourseModulesRepository) {}

  async create(courseId: string, input: CreateModuleDto): Promise<CourseModuleRecord> {
    const course = await this.modules.findCourseState(courseId);

    if (!course) {
      throw new AppException(ERROR_CODES.RESOURCE_NOT_FOUND, 'Khóa học không tồn tại');
    }

    if (course.status !== 'DRAFT') {
      throw new AppException(
        ERROR_CODES.RESOURCE_CONFLICT,
        'Chỉ có thể thêm module khi khóa học ở trạng thái DRAFT'
      );
    }

    return this.modules.createModule({
      courseId,
      title: input.title,
      description: input.description ?? null,
      displayOrder: input.displayOrder ?? 0,
    });
  }

  async update(moduleId: string, input: UpdateModuleDto): Promise<CourseModuleRecord> {
    const row = await this.modules.findWithCourseState(moduleId);

    if (!row) {
      throw new AppException(ERROR_CODES.RESOURCE_NOT_FOUND, 'Module không tồn tại');
    }

    if (row.course.status !== 'DRAFT') {
      throw new AppException(
        ERROR_CODES.RESOURCE_CONFLICT,
        'Chỉ có thể chỉnh sửa module khi khóa học ở trạng thái DRAFT'
      );
    }

    const data: Prisma.CourseModuleUpdateInput = {};
    const copyable = ['title', 'description', 'displayOrder'] as const;

    for (const key of copyable) {
      if (input[key] !== undefined) {
        (data as Record<string, unknown>)[key] = input[key];
      }
    }

    return this.modules.updateModule(moduleId, data);
  }
}
