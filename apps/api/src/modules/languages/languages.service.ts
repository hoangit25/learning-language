import { Injectable } from '@nestjs/common';

import { AppException, ERROR_CODES } from '../../common/http/error-codes';
import {
  type PageRequest,
  type PaginatedResult,
  paginated,
  resolvePageRequest,
} from '../../common/pagination/pagination';

import type { PublicLanguage } from './language.types';
import { LanguagesRepository } from './languages.repository';

@Injectable()
export class LanguagesService {
  constructor(private readonly languages: LanguagesRepository) {}

  async list(request: PageRequest): Promise<PaginatedResult<PublicLanguage>> {
    const { page, pageSize } = resolvePageRequest(request);
    const { items, total } = await this.languages.findActivePage((page - 1) * pageSize, pageSize);

    return paginated(items, request, total);
  }

  async getById(id: string): Promise<PublicLanguage> {
    const language = await this.languages.findActiveById(id);

    if (!language) {
      throw new AppException(ERROR_CODES.RESOURCE_NOT_FOUND, 'Ngôn ngữ không tồn tại');
    }

    return language;
  }
}
