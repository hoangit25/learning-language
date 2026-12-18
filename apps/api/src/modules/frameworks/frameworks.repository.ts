import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { PrismaService } from '../../prisma/prisma.service';

import {
  FRAMEWORK_SELECT,
  LEVEL_SELECT,
  type PublicFramework,
  type PublicFrameworkWithLevels,
} from './framework.types';

export interface FrameworkPage {
  items: PublicFramework[];
  total: number;
}

/**
 * Read-only framework/level access (P3-02, DEC-023). Inactive languages, frameworks,
 * versions and levels are all hidden; levels are ordered by display order.
 */
@Injectable()
export class FrameworksRepository {
  constructor(private readonly prisma: PrismaService) {}

  async isLanguageActive(languageId: string): Promise<boolean> {
    const count = await this.prisma.language.count({
      where: { id: languageId, isActive: true },
    });

    return count > 0;
  }

  async findActiveByLanguage(
    languageId: string,
    skip: number,
    take: number
  ): Promise<FrameworkPage> {
    const where: Prisma.LearningFrameworkWhereInput = {
      languageId,
      isActive: true,
      language: { isActive: true },
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.learningFramework.findMany({
        where,
        select: FRAMEWORK_SELECT,
        orderBy: [{ code: 'asc' }],
        skip,
        take,
      }),
      this.prisma.learningFramework.count({ where }),
    ]);

    return { items, total };
  }

  async findWithLevels(id: string): Promise<PublicFrameworkWithLevels | null> {
    return this.prisma.learningFramework.findFirst({
      where: { id, isActive: true, language: { isActive: true } },
      select: {
        ...FRAMEWORK_SELECT,
        versions: {
          where: { isActive: true },
          orderBy: [{ version: 'asc' }],
          select: {
            id: true,
            version: true,
            name: true,
            levels: {
              where: { isActive: true },
              orderBy: [{ displayOrder: 'asc' }, { code: 'asc' }],
              select: LEVEL_SELECT,
            },
          },
        },
      },
    });
  }
}
