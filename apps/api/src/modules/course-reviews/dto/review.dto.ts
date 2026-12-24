import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export const REVIEW_DECISIONS = ['APPROVED', 'REJECTED'] as const;

export type ReviewDecisionInput = (typeof REVIEW_DECISIONS)[number];

export class ReviewCourseDto {
  @IsIn(REVIEW_DECISIONS, { message: 'decision phải là APPROVED hoặc REJECTED' })
  decision!: ReviewDecisionInput;

  /** Required when the decision is REJECTED; validated in the service for a precise message. */
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(2000, { message: 'Nhận xét không được vượt quá 2000 ký tự' })
  comment?: string | null;
}
