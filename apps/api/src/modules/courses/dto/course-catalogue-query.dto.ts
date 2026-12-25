import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional, IsString, IsUUID, Length } from 'class-validator';

import { PaginationQueryDto } from '../../../common/pagination/pagination-query.dto';

/** Accepts the documented `true`/`false` strings; anything else reaches `@IsBoolean` unchanged. */
function toBoolean(value: unknown): unknown {
  if (value === 'true') {
    return true;
  }

  if (value === 'false') {
    return false;
  }

  return value;
}

/** Public catalogue filters (P4-01). Pagination follows DEC-014. */
export class CourseCatalogueQueryDto extends PaginationQueryDto {
  @IsUUID('4', { message: 'languageId không hợp lệ' })
  @IsOptional()
  languageId?: string;

  @IsUUID('4', { message: 'levelId không hợp lệ' })
  @IsOptional()
  levelId?: string;

  @IsUUID('4', { message: 'categoryId không hợp lệ' })
  @IsOptional()
  categoryId?: string;

  @Transform(({ value }) => toBoolean(value))
  @IsBoolean({ message: 'isFree phải là boolean' })
  @IsOptional()
  isFree?: boolean;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'q phải là chuỗi' })
  @Length(1, 100, { message: 'q phải có từ 1 đến 100 ký tự' })
  @IsOptional()
  q?: string;
}
