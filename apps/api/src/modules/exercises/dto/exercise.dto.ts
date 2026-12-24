import { Transform } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

import { EXERCISE_TYPES } from '../exercise-content';

const trim = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

export class CreateExerciseDto {
  @IsIn(EXERCISE_TYPES, { message: 'Loại bài tập không được hỗ trợ trong MVP' })
  type!: (typeof EXERCISE_TYPES)[number];

  @Transform(trim)
  @IsString({ message: 'Đề bài phải là chuỗi' })
  @MinLength(1, { message: 'Đề bài không được để trống' })
  @MaxLength(5000, { message: 'Đề bài không được vượt quá 5000 ký tự' })
  prompt!: string;

  /** Deep per-type validation happens in exercise-content.ts. */
  @IsOptional()
  options?: unknown;

  @IsObject({ message: 'correctAnswer phải là object' })
  correctAnswer!: Record<string, unknown>;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(2000, { message: 'Giải thích không được vượt quá 2000 ký tự' })
  explanation?: string | null;

  @IsOptional()
  @IsInt({ message: 'points phải là số nguyên' })
  @Min(1, { message: 'points phải từ 1 đến 100' })
  @Max(100, { message: 'points phải từ 1 đến 100' })
  points?: number;

  @IsOptional()
  @IsInt({ message: 'displayOrder phải là số nguyên' })
  @Min(0, { message: 'displayOrder không được âm' })
  displayOrder?: number;
}

export class UpdateExerciseDto {
  @IsOptional()
  @IsIn(EXERCISE_TYPES, { message: 'Loại bài tập không được hỗ trợ trong MVP' })
  type?: (typeof EXERCISE_TYPES)[number];

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(1, { message: 'Đề bài không được để trống' })
  @MaxLength(5000)
  prompt?: string;

  @IsOptional()
  options?: unknown;

  @IsOptional()
  @IsObject({ message: 'correctAnswer phải là object' })
  correctAnswer?: Record<string, unknown>;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(2000)
  explanation?: string | null;

  @IsOptional()
  @IsInt({ message: 'points phải là số nguyên' })
  @Min(1, { message: 'points phải từ 1 đến 100' })
  @Max(100, { message: 'points phải từ 1 đến 100' })
  points?: number;

  @IsOptional()
  @IsInt({ message: 'displayOrder phải là số nguyên' })
  @Min(0, { message: 'displayOrder không được âm' })
  displayOrder?: number;
}
