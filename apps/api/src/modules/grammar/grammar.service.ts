import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';

import { AppException, ERROR_CODES } from '../../common/http/error-codes';

import type { CreateGrammarDto, UpdateGrammarDto } from './dto/grammar.dto';
import { GrammarRepository } from './grammar.repository';
import type { GrammarRecord } from './grammar.types';

@Injectable()
export class GrammarService {
  constructor(private readonly grammar: GrammarRepository) {}

  async create(input: CreateGrammarDto): Promise<GrammarRecord> {
    if (!(await this.grammar.isLanguageActive(input.languageId))) {
      throw new AppException(ERROR_CODES.VALIDATION_ERROR, 'Dữ liệu ngữ pháp không hợp lệ', [
        { field: 'languageId', message: 'Ngôn ngữ không tồn tại hoặc đã ngừng hoạt động' },
      ]);
    }

    if (input.levelId && !(await this.grammar.isLevelOfLanguage(input.levelId, input.languageId))) {
      throw new AppException(ERROR_CODES.VALIDATION_ERROR, 'Dữ liệu ngữ pháp không hợp lệ', [
        { field: 'levelId', message: 'Cấp độ không thuộc ngôn ngữ của điểm ngữ pháp' },
      ]);
    }

    return this.grammar.create({
      languageId: input.languageId,
      levelId: input.levelId ?? null,
      title: input.title,
      explanation: input.explanation,
      structure: input.structure ?? null,
      examples: input.examples ?? [],
      exceptions: input.exceptions ?? null,
      displayOrder: input.displayOrder ?? 0,
    });
  }

  async update(id: string, input: UpdateGrammarDto): Promise<GrammarRecord> {
    const existing = await this.grammar.findById(id);

    if (!existing) {
      throw new AppException(ERROR_CODES.RESOURCE_NOT_FOUND, 'Điểm ngữ pháp không tồn tại');
    }

    if (
      input.levelId &&
      !(await this.grammar.isLevelOfLanguage(input.levelId, existing.languageId))
    ) {
      throw new AppException(ERROR_CODES.VALIDATION_ERROR, 'Dữ liệu ngữ pháp không hợp lệ', [
        { field: 'levelId', message: 'Cấp độ không thuộc ngôn ngữ của điểm ngữ pháp' },
      ]);
    }

    const data: Prisma.GrammarPointUpdateInput = {};
    const copyable = [
      'title',
      'explanation',
      'structure',
      'examples',
      'exceptions',
      'displayOrder',
    ] as const;

    for (const key of copyable) {
      if (input[key] !== undefined) {
        (data as Record<string, unknown>)[key] = input[key];
      }
    }

    if (input.levelId !== undefined) {
      data.level = input.levelId ? { connect: { id: input.levelId } } : { disconnect: true };
    }

    return this.grammar.update(id, data);
  }
}
