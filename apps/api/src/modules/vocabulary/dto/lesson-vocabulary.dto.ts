import { IsInt, IsOptional, IsUUID, Max, Min } from 'class-validator';

/**
 * Attaches a vocabulary entry to a lesson (P4-05). `displayOrder` is optional: when omitted the link
 * is appended after the lesson's last entry.
 */
export class AttachLessonVocabularyDto {
  @IsUUID('4', { message: 'vocabularyId không hợp lệ' })
  vocabularyId!: string;

  @IsOptional()
  @IsInt({ message: 'displayOrder phải là số nguyên' })
  @Min(0, { message: 'displayOrder không được âm' })
  @Max(32000, { message: 'displayOrder quá lớn' })
  displayOrder?: number;
}
