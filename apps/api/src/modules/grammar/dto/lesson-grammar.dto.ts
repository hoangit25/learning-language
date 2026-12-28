import { IsInt, IsOptional, IsUUID, Max, Min } from 'class-validator';

/**
 * Attaches a grammar point to a lesson (P4-06). `displayOrder` is optional: when omitted the link is
 * appended after the lesson's last grammar entry.
 */
export class AttachLessonGrammarDto {
  @IsUUID('4', { message: 'grammarPointId không hợp lệ' })
  grammarPointId!: string;

  @IsOptional()
  @IsInt({ message: 'displayOrder phải là số nguyên' })
  @Min(0, { message: 'displayOrder không được âm' })
  @Max(32000, { message: 'displayOrder quá lớn' })
  displayOrder?: number;
}
