import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { PrismaService } from '../../prisma/prisma.service';

import { LANGUAGE_SELECT, type PublicLanguage } from './language.types';

export interface LanguagePage {
  items: PublicLanguage[];
  total: number;
}

/**
 * Read-only catalogue access (P3-01). Only active languages are exposed; ordering follows
 * the approved display order and then the name.
 */
@Injectable()
export class LanguagesRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findActivePage(skip: number, take: number): Promise<LanguagePage> {
    const where: Prisma.LanguageWhereInput = { isActive: true };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.language.findMany({
        where,
        select: LANGUAGE_SELECT,
        orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }],
        skip,
        take,
      }),
      this.prisma.language.count({ where }),
    ]);

    return { items, total };
  }

  async findActiveById(id: string): Promise<PublicLanguage | null> {
    return this.prisma.language.findFirst({
      where: { id, isActive: true },
      select: LANGUAGE_SELECT,
    });
  }
}
