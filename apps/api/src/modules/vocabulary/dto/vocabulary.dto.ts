import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

const LANGUAGE_CODE_PATTERN = /^[a-z]{2,3}(?:-[A-Z]{2})?$/;

const trim = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

const lower = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

export class VocabularyTranslationDto {
  @Transform(lower)
  @IsString()
  @Matches(LANGUAGE_CODE_PATTERN, {
    message: 'languageCode phải là mã ISO như vi, en, zh hoặc pt-BR',
  })
  languageCode!: string;

  @Transform(trim)
  @IsString()
  @MinLength(1, { message: 'Bản dịch không được để trống' })
  @MaxLength(500, { message: 'Bản dịch không được vượt quá 500 ký tự' })
  translation!: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(500, { message: 'Ghi chú không được vượt quá 500 ký tự' })
  notes?: string | null;
}

export class CreateVocabularyDto {
  @IsUUID('4', { message: 'languageId không hợp lệ' })
  languageId!: string;

  @Transform(trim)
  @IsString({ message: 'Từ phải là chuỗi' })
  @MinLength(1, { message: 'Từ không được để trống' })
  @MaxLength(200, { message: 'Từ không được vượt quá 200 ký tự' })
  term!: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(200, { message: 'Cách đọc không được vượt quá 200 ký tự' })
  reading?: string | null;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(50, { message: 'Từ loại không được vượt quá 50 ký tự' })
  partOfSpeech?: string | null;

  @Transform(trim)
  @IsString({ message: 'Định nghĩa phải là chuỗi' })
  @MinLength(1, { message: 'Định nghĩa không được để trống' })
  @MaxLength(5000, { message: 'Định nghĩa không được vượt quá 5000 ký tự' })
  definition!: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10, { message: 'Tối đa 10 ví dụ' })
  @IsString({ each: true })
  @MaxLength(300, { each: true })
  examples?: string[];

  @IsOptional()
  @IsInt({ message: 'difficulty phải là số nguyên' })
  @Min(1, { message: 'difficulty phải từ 1 đến 5' })
  @Max(5, { message: 'difficulty phải từ 1 đến 5' })
  difficulty?: number;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10, { message: 'Tối đa 10 tag' })
  @IsString({ each: true })
  @MaxLength(50, { each: true })
  tags?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10, { message: 'Tối đa 10 bản dịch' })
  @ValidateNested({ each: true })
  @Type(() => VocabularyTranslationDto)
  translations?: VocabularyTranslationDto[];
}

export class UpdateVocabularyDto {
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(1, { message: 'Từ không được để trống' })
  @MaxLength(200)
  term?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(200)
  reading?: string | null;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(50)
  partOfSpeech?: string | null;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(1, { message: 'Định nghĩa không được để trống' })
  @MaxLength(5000)
  definition?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10, { message: 'Tối đa 10 ví dụ' })
  @IsString({ each: true })
  @MaxLength(300, { each: true })
  examples?: string[];

  @IsOptional()
  @IsInt({ message: 'difficulty phải là số nguyên' })
  @Min(1, { message: 'difficulty phải từ 1 đến 5' })
  @Max(5, { message: 'difficulty phải từ 1 đến 5' })
  difficulty?: number;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10, { message: 'Tối đa 10 tag' })
  @IsString({ each: true })
  @MaxLength(50, { each: true })
  tags?: string[];

  /** When provided, the translation set is replaced. */
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10, { message: 'Tối đa 10 bản dịch' })
  @ValidateNested({ each: true })
  @Type(() => VocabularyTranslationDto)
  translations?: VocabularyTranslationDto[];
}
