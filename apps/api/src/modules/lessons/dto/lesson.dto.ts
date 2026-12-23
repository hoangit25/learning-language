import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsOptional,
  IsString,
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

export class CreateLessonDto {
  @Transform(trim)
  @IsString({ message: 'Tiêu đề phải là chuỗi' })
  @MinLength(1, { message: 'Tiêu đề không được để trống' })
  @MaxLength(200, { message: 'Tiêu đề không được vượt quá 200 ký tự' })
  title!: string;

  @Transform(normaliseSlug)
  @IsString({ message: 'Slug phải là chuỗi' })
  @MinLength(1, { message: 'Slug không được để trống' })
  @MaxLength(200)
  @Matches(SLUG_PATTERN, { message: 'Slug chỉ gồm chữ thường, số và dấu gạch ngang' })
  slug!: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(500, { message: 'Tóm tắt không được vượt quá 500 ký tự' })
  summary?: string | null;

  /** Deep validation happens in lesson-blocks.ts so field paths stay precise. */
  @IsArray({ message: 'contentBlocks phải là mảng' })
  @ArrayMaxSize(100, { message: 'Không được vượt quá 100 block' })
  contentBlocks!: unknown[];

  @IsOptional()
  @IsInt({ message: 'estimatedMinutes phải là số nguyên' })
  @Min(0, { message: 'estimatedMinutes không được âm' })
  estimatedMinutes?: number;

  @IsOptional()
  @IsInt({ message: 'displayOrder phải là số nguyên' })
  @Min(0, { message: 'displayOrder không được âm' })
  displayOrder?: number;
}

export class UpdateLessonDto {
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
  @Transform(trim)
  @IsString()
  @MaxLength(500)
  summary?: string | null;

  @IsOptional()
  @IsArray({ message: 'contentBlocks phải là mảng' })
  @ArrayMaxSize(100, { message: 'Không được vượt quá 100 block' })
  contentBlocks?: unknown[];

  @IsOptional()
  @IsInt({ message: 'estimatedMinutes phải là số nguyên' })
  @Min(0, { message: 'estimatedMinutes không được âm' })
  estimatedMinutes?: number;

  @IsOptional()
  @IsInt({ message: 'displayOrder phải là số nguyên' })
  @Min(0, { message: 'displayOrder không được âm' })
  displayOrder?: number;
}
