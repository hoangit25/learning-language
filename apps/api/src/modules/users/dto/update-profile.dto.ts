import { Transform } from 'class-transformer';
import { IsString, MaxLength, MinLength } from 'class-validator';

/** Self-service profile update (P2-11). Avatar and locale wait for the profile table. */
export class UpdateProfileDto {
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'Tên hiển thị phải là chuỗi' })
  @MinLength(1, { message: 'Tên hiển thị không được để trống' })
  @MaxLength(100, { message: 'Tên hiển thị không được vượt quá 100 ký tự' })
  displayName!: string;
}
