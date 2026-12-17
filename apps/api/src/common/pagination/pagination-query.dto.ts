import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

/** Pagination contract (DEC-014, docs/04-API-SPECIFICATION.md section 4). */
export const DEFAULT_PAGE = 1;
export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

export class PaginationQueryDto {
  @Type(() => Number)
  @IsInt({ message: 'page phải là số nguyên' })
  @Min(1, { message: 'page phải lớn hơn hoặc bằng 1' })
  @IsOptional()
  page: number = DEFAULT_PAGE;

  @Type(() => Number)
  @IsInt({ message: 'pageSize phải là số nguyên' })
  @Min(1, { message: 'pageSize phải lớn hơn hoặc bằng 1' })
  @Max(MAX_PAGE_SIZE, { message: `pageSize không được vượt quá ${MAX_PAGE_SIZE}` })
  @IsOptional()
  pageSize: number = DEFAULT_PAGE_SIZE;
}
