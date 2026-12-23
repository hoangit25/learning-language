import { Injectable } from '@nestjs/common';
import type { CourseStatus, Prisma } from '@prisma/client';

import { PrismaService } from '../../prisma/prisma.service';

import { MODULE_SELECT, type CourseModuleRecord } from './module.types';

export interface CourseState {
  id: string;
  status: CourseStatus;
}

export interface ModuleWithCourseState {
  module: CourseModuleRecord;
  course: CourseState;
}

export interface CreateModuleData {
  courseId: string;
  title: string;
  description: string | null;
  displayOrder: number;
}

@Injectable()
export class CourseModulesRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findCourseState(courseId: string): Promise<CourseState | null> {
    return this.prisma.course.findUnique({
      where: { id: courseId },
      select: { id: true, status: true },
    });
  }

  async findWithCourseState(moduleId: string): Promise<ModuleWithCourseState | null> {
    const row = await this.prisma.courseModule.findUnique({
      where: { id: moduleId },
      select: {
        ...MODULE_SELECT,
        course: { select: { id: true, status: true } },
      },
    });

    if (!row) {
      return null;
    }

    const { course, ...module } = row;

    return { module, course };
  }

  async createModule(data: CreateModuleData): Promise<CourseModuleRecord> {
    return this.prisma.courseModule.create({
      data,
      select: MODULE_SELECT,
    });
  }

  async updateModule(
    moduleId: string,
    data: Prisma.CourseModuleUpdateInput
  ): Promise<CourseModuleRecord> {
    return this.prisma.courseModule.update({
      where: { id: moduleId },
      data,
      select: MODULE_SELECT,
    });
  }
}
