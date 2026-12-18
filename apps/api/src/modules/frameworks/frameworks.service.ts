import { Injectable } from '@nestjs/common';

import { AppException, ERROR_CODES } from '../../common/http/error-codes';
import {
  type PageRequest,
  type PaginatedResult,
  paginated,
  resolvePageRequest,
} from '../../common/pagination/pagination';

import type { PublicFramework, PublicFrameworkWithLevels } from './framework.types';
import { FrameworksRepository } from './frameworks.repository';

@Injectable()
export class FrameworksService {
  constructor(private readonly frameworks: FrameworksRepository) {}

  async listByLanguage(
    languageId: string,
    request: PageRequest
  ): Promise<PaginatedResult<PublicFramework>> {
    const languageExists = await this.frameworks.isLanguageActive(languageId);

    if (!languageExists) {
      throw new AppException(ERROR_CODES.RESOURCE_NOT_FOUND, 'Ngôn ngữ không tồn tại');
    }

    const { page, pageSize } = resolvePageRequest(request);
    const { items, total } = await this.frameworks.findActiveByLanguage(
      languageId,
      (page - 1) * pageSize,
      pageSize
    );

    return paginated(items, request, total);
  }

  async getWithLevels(id: string): Promise<PublicFrameworkWithLevels> {
    const framework = await this.frameworks.findWithLevels(id);

    if (!framework) {
      throw new AppException(ERROR_CODES.RESOURCE_NOT_FOUND, 'Khung năng lực không tồn tại');
    }

    return framework;
  }
}
