import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { AppException, ERROR_CODES } from '../../common/http/error-codes';
import { PrismaService } from '../../prisma/prisma.service';

import { GRAMMAR_SELECT, type GrammarRecord } from './grammar.types';

export interface CreateGrammarData {
  languageId: string;
  levelId: string | null;
  title: string;
  explanation: string;
  structure: string | null;
  examples: string[];
  exceptions: string | null;
  displayOrder: number;
}

@Injectable()
export class GrammarRepository {
  constructor(private readonly prisma: PrismaService) {}

  async isLanguageActive(languageId: string): Promise<boolean> {
    const count = await this.prisma.language.count({
      where: { id: languageId, isActive: true },
    });

    return count > 0;
  }

  async isLevelOfLanguage(levelId: string, languageId: string): Promise<boolean> {
    const row = await this.prisma.proficiencyLevel.findFirst({
      where: {
        id: levelId,
        isActive: true,
        frameworkVersion: { framework: { languageId, isActive: true } },
      },
      select: { id: true },
    });

    return row !== null;
  }

  async create(data: CreateGrammarData): Promise<GrammarRecord> {
    try {
      return await this.prisma.grammarPoint.create({ data, select: GRAMMAR_SELECT });
    } catch (error) {
      this.rethrowDuplicate(error);
      throw error;
    }
  }

  async findById(id: string): Promise<GrammarRecord | null> {
    return this.prisma.grammarPoint.findUnique({
      where: { id },
      select: GRAMMAR_SELECT,
    });
  }

  async update(id: string, data: Prisma.GrammarPointUpdateInput): Promise<GrammarRecord> {
    try {
      return await this.prisma.grammarPoint.update({
        where: { id },
        data,
        select: GRAMMAR_SELECT,
      });
    } catch (error) {
      this.rethrowDuplicate(error);
      throw error;
    }
  }

  private rethrowDuplicate(error: unknown): void {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new AppException(
        ERROR_CODES.RESOURCE_CONFLICT,
        'Tiêu đề ngữ pháp đã tồn tại cho ngôn ngữ này'
      );
    }
  }
}
