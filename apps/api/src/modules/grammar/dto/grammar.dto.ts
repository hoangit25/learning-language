import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

const trim = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

export class CreateGrammarDto {
  @IsUUID('4', { message: 'languageId không hợp lệ' })
  languageId!: string;

  @IsOptional()
  @IsUUID('4', { message: 'levelId không hợp lệ' })
  levelId?: string | null;

  @Transform(trim)
  @IsString({ message: 'Tiêu đề phải là chuỗi' })
  @MinLength(1, { message: 'Tiêu đề không được để trống' })
  @MaxLength(200, { message: 'Tiêu đề không được vượt quá 200 ký tự' })
  title!: string;

  @Transform(trim)
  @IsString({ message: 'Giải thích phải là chuỗi' })
  @MinLength(1, { message: 'Giải thích không được để trống' })
  @MaxLength(10000, { message: 'Giải thích không được vượt quá 10000 ký tự' })
  explanation!: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(500, { message: 'Cấu trúc không được vượt quá 500 ký tự' })
  structure?: string | null;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10, { message: 'Tối đa 10 ví dụ' })
  @IsString({ each: true })
  @MaxLength(300, { each: true })
  examples?: string[];

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(2000, { message: 'Ngoại lệ không được vượt quá 2000 ký tự' })
  exceptions?: string | null;

  @IsOptional()
  @IsInt({ message: 'displayOrder phải là số nguyên' })
  @Min(0, { message: 'displayOrder không được âm' })
  displayOrder?: number;
}

export class UpdateGrammarDto {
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
  @Transform(trim)
  @IsString()
  @MinLength(1, { message: 'Giải thích không được để trống' })
  @MaxLength(10000)
  explanation?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(500)
  structure?: string | null;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10, { message: 'Tối đa 10 ví dụ' })
  @IsString({ each: true })
  @MaxLength(300, { each: true })
  examples?: string[];

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(2000)
  exceptions?: string | null;

  @IsOptional()
  @IsInt({ message: 'displayOrder phải là số nguyên' })
  @Min(0, { message: 'displayOrder không được âm' })
  displayOrder?: number;
}
