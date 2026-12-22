import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  Matches,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const trim = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

const normaliseSlug = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

/** Course creation (P3-04). Courses always start as DRAFT; publication is P3-10/P3-11. */
export class CreateCourseDto {
  @IsUUID('4', { message: 'languageId không hợp lệ' })
  languageId!: string;

  @IsOptional()
  @IsUUID('4', { message: 'categoryId không hợp lệ' })
  categoryId?: string | null;

  @IsOptional()
  @IsUUID('4', { message: 'levelId không hợp lệ' })
  levelId?: string | null;

  @Transform(trim)
  @IsString({ message: 'Tiêu đề phải là chuỗi' })
  @MinLength(1, { message: 'Tiêu đề không được để trống' })
  @MaxLength(200, { message: 'Tiêu đề không được vượt quá 200 ký tự' })
  title!: string;

  @Transform(normaliseSlug)
  @IsString({ message: 'Slug phải là chuỗi' })
  @MinLength(1, { message: 'Slug không được để trống' })
  @MaxLength(200, { message: 'Slug không được vượt quá 200 ký tự' })
  @Matches(SLUG_PATTERN, { message: 'Slug chỉ gồm chữ thường, số và dấu gạch ngang' })
  slug!: string;

  @IsString({ message: 'Mô tả phải là chuỗi' })
  @MinLength(1, { message: 'Mô tả không được để trống' })
  @MaxLength(10000, { message: 'Mô tả không được vượt quá 10000 ký tự' })
  description!: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(300, { message: 'Mô tả ngắn không được vượt quá 300 ký tự' })
  shortDescription?: string | null;

  @IsOptional()
  @IsUrl({}, { message: 'thumbnailUrl phải là URL hợp lệ' })
  @MaxLength(500, { message: 'thumbnailUrl không được vượt quá 500 ký tự' })
  thumbnailUrl?: string | null;

  @IsBoolean({ message: 'isFree phải là boolean' })
  isFree!: boolean;

  @IsOptional()
  @IsInt({ message: 'priceVnd phải là số nguyên' })
  @Min(0, { message: 'priceVnd không được âm' })
  priceVnd?: number;

  @IsOptional()
  @IsInt({ message: 'estimatedHours phải là số nguyên' })
  @Min(0, { message: 'estimatedHours không được âm' })
  estimatedHours?: number | null;

  @IsArray()
  @ArrayMinSize(1, { message: 'Cần ít nhất một mục tiêu học tập' })
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(300, { each: true })
  learningObjectives!: string[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(300, { each: true })
  prerequisites?: string[];
}

/** Editable fields of a DRAFT course; language and status are managed elsewhere. */
export class UpdateCourseDto {
  @IsOptional()
  @IsUUID('4', { message: 'categoryId không hợp lệ' })
  categoryId?: string | null;

  @IsOptional()
  @IsUUID('4', { message: 'levelId không hợp lệ' })
  levelId?: string | null;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(1, { message: 'Tiêu đề không được để trống' })
  @MaxLength(200)
  title?: string;

  @IsOptional()
  @Transform(normaliseSlug)
  @IsString()
  @MinLength(1, { message: 'Slug không được để trống' })
  @MaxLength(200)
  @Matches(SLUG_PATTERN, { message: 'Slug chỉ gồm chữ thường, số và dấu gạch ngang' })
  slug?: string;

  @IsOptional()
  @IsString()
  @MinLength(1, { message: 'Mô tả không được để trống' })
  @MaxLength(10000)
  description?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(300)
  shortDescription?: string | null;

  @IsOptional()
  @IsUrl({}, { message: 'thumbnailUrl phải là URL hợp lệ' })
  @MaxLength(500)
  thumbnailUrl?: string | null;

  @IsOptional()
  @IsBoolean()
  isFree?: boolean;

  @IsOptional()
  @IsInt({ message: 'priceVnd phải là số nguyên' })
  @Min(0, { message: 'priceVnd không được âm' })
  priceVnd?: number;

  @IsOptional()
  @IsInt({ message: 'estimatedHours phải là số nguyên' })
  @Min(0, { message: 'estimatedHours không được âm' })
  estimatedHours?: number | null;

  @IsOptional()
  @IsArray()
  @ArrayMinSize(1, { message: 'Cần ít nhất một mục tiêu học tập' })
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(300, { each: true })
  learningObjectives?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(300, { each: true })
  prerequisites?: string[];
}
