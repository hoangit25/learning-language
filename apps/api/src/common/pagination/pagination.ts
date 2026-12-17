import type { PaginationMeta } from '../http/api-response';

import { DEFAULT_PAGE, DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from './pagination-query.dto';

export interface PageRequest {
  page?: number;
  pageSize?: number;
}

export interface SkipTake {
  skip: number;
  take: number;
}

export interface PaginatedResult<T> {
  items: T[];
  pagination: PaginationMeta;
}

function normaliseInteger(value: number | undefined, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }

  const integer = Math.trunc(value);

  return integer > 0 ? integer : fallback;
}

/** Resolves the effective pagination values, applying the approved defaults and maximum. */
export function resolvePageRequest(request: PageRequest = {}): Required<PageRequest> {
  const page = normaliseInteger(request.page, DEFAULT_PAGE);
  const requestedSize = normaliseInteger(request.pageSize, DEFAULT_PAGE_SIZE);

  return {
    page,
    pageSize: Math.min(requestedSize, MAX_PAGE_SIZE),
  };
}

/** Converts a page request into ORM skip/take values. */
export function toSkipTake(request: PageRequest = {}): SkipTake {
  const { page, pageSize } = resolvePageRequest(request);

  return { skip: (page - 1) * pageSize, take: pageSize };
}

/** Builds the `meta.pagination` object; `total` is the total number of matching records. */
export function buildPaginationMeta(request: PageRequest, total: number): PaginationMeta {
  const { page, pageSize } = resolvePageRequest(request);
  const safeTotal = Number.isFinite(total) && total > 0 ? Math.trunc(total) : 0;

  return {
    page,
    pageSize,
    total: safeTotal,
    totalPages: safeTotal === 0 ? 0 : Math.ceil(safeTotal / pageSize),
  };
}

export function paginated<T>(items: T[], request: PageRequest, total: number): PaginatedResult<T> {
  return { items, pagination: buildPaginationMeta(request, total) };
}

/**
 * Type guard used by the response interceptor to hoist pagination into `meta`.
 * Controllers therefore return `{ items, pagination }` and the envelope stays consistent.
 */
export function isPaginatedResult(value: unknown): value is PaginatedResult<unknown> {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const candidate = value as { items?: unknown; pagination?: unknown };

  return (
    Array.isArray(candidate.items) &&
    typeof candidate.pagination === 'object' &&
    candidate.pagination !== null
  );
}
