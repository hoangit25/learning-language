import { Injectable } from '@nestjs/common';

import { AppException, ERROR_CODES } from '../../common/http/error-codes';

import { CategoriesRepository } from './categories.repository';
import type { CategoryNode, CategoryRecord } from './category.types';

function sortNodes(nodes: CategoryNode[]): CategoryNode[] {
  nodes.sort(
    (left, right) => left.displayOrder - right.displayOrder || left.name.localeCompare(right.name)
  );

  for (const node of nodes) {
    sortNodes(node.children);
  }

  return nodes;
}

/**
 * Builds the category tree from a flat ordered list. A row whose parent is not part of the
 * active result (inactive parent) becomes a root instead of disappearing silently.
 */
export function buildCategoryTree(rows: CategoryRecord[]): CategoryNode[] {
  const nodes = new Map<string, CategoryNode>();

  for (const row of rows) {
    nodes.set(row.id, { ...row, children: [] });
  }

  const roots: CategoryNode[] = [];

  for (const node of nodes.values()) {
    const parent = node.parentId ? nodes.get(node.parentId) : undefined;

    if (parent) {
      parent.children.push(node);
    } else {
      roots.push(node);
    }
  }

  return sortNodes(roots);
}

@Injectable()
export class CategoriesService {
  constructor(private readonly categories: CategoriesRepository) {}

  async tree(languageId: string): Promise<CategoryNode[]> {
    const languageExists = await this.categories.isLanguageActive(languageId);

    if (!languageExists) {
      throw new AppException(ERROR_CODES.RESOURCE_NOT_FOUND, 'Ngôn ngữ không tồn tại');
    }

    const rows = await this.categories.findActiveByLanguage(languageId);

    return buildCategoryTree(rows);
  }
}
