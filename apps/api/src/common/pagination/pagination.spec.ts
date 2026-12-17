import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import {
  buildPaginationMeta,
  isPaginatedResult,
  paginated,
  resolvePageRequest,
  toSkipTake,
} from './pagination';
import {
  DEFAULT_PAGE,
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  PaginationQueryDto,
} from './pagination-query.dto';

describe('pagination contract (DEC-014)', () => {
  it('uses the approved defaults', () => {
    expect(DEFAULT_PAGE).toBe(1);
    expect(DEFAULT_PAGE_SIZE).toBe(20);
    expect(MAX_PAGE_SIZE).toBe(100);
    expect(resolvePageRequest()).toEqual({ page: DEFAULT_PAGE, pageSize: DEFAULT_PAGE_SIZE });
  });

  it('caps pageSize at the approved maximum', () => {
    expect(resolvePageRequest({ page: 1, pageSize: 5000 }).pageSize).toBe(MAX_PAGE_SIZE);
  });

  it('falls back to defaults for invalid values', () => {
    expect(resolvePageRequest({ page: 0, pageSize: -3 })).toEqual({ page: 1, pageSize: 20 });
    expect(resolvePageRequest({ page: Number.NaN })).toEqual({ page: 1, pageSize: 20 });
    expect(resolvePageRequest({ pageSize: 12.9 }).pageSize).toBe(12);
  });

  it('converts a page request into skip/take', () => {
    expect(toSkipTake({ page: 3, pageSize: 10 })).toEqual({ skip: 20, take: 10 });
    expect(toSkipTake()).toEqual({ skip: 0, take: 20 });
  });

  it('builds pagination metadata', () => {
    expect(buildPaginationMeta({ page: 2, pageSize: 5 }, 42)).toEqual({
      page: 2,
      pageSize: 5,
      total: 42,
      totalPages: 9,
    });
    expect(buildPaginationMeta({}, 0)).toEqual({ page: 1, pageSize: 20, total: 0, totalPages: 0 });
    expect(buildPaginationMeta({}, -1).total).toBe(0);
  });

  it('detects paginated results for envelope hoisting', () => {
    expect(isPaginatedResult(paginated([1, 2], { page: 1, pageSize: 2 }, 2))).toBe(true);
    expect(isPaginatedResult([1, 2])).toBe(false);
    expect(isPaginatedResult(null)).toBe(false);
    expect(isPaginatedResult({ items: [] })).toBe(false);
    expect(isPaginatedResult({ pagination: {} })).toBe(false);
  });

  describe('PaginationQueryDto', () => {
    it('applies defaults when the query is empty', async () => {
      const dto = plainToInstance(PaginationQueryDto, {});
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.page).toBe(1);
      expect(dto.pageSize).toBe(20);
    });

    it('rejects pageSize above the maximum', async () => {
      const errors = await validate(plainToInstance(PaginationQueryDto, { pageSize: 101 }));

      expect(errors.map((error) => error.property)).toContain('pageSize');
    });

    it('rejects page below 1', async () => {
      const errors = await validate(plainToInstance(PaginationQueryDto, { page: 0 }));

      expect(errors.map((error) => error.property)).toContain('page');
    });

    it('rejects non-integer values', async () => {
      const errors = await validate(plainToInstance(PaginationQueryDto, { pageSize: '2.5' }));

      expect(errors.map((error) => error.property)).toContain('pageSize');
    });
  });
});
