import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service';

import { CATEGORY_SELECT, type CategoryRecord } from './category.types';

/** Read-only category access (P3-03). Inactive categories and inactive languages are hidden. */
@Injectable()
export class CategoriesRepository {
  constructor(private readonly prisma: PrismaService) {}

  async isLanguageActive(languageId: string): Promise<boolean> {
    const count = await this.prisma.language.count({
      where: { id: languageId, isActive: true },
    });

    return count > 0;
  }

  async findActiveByLanguage(languageId: string): Promise<CategoryRecord[]> {
    return this.prisma.courseCategory.findMany({
      where: { languageId, isActive: true, language: { isActive: true } },
      select: CATEGORY_SELECT,
      orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }],
    });
  }
}
