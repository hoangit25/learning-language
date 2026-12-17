import { Transform } from 'class-transformer';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '../password/password-policy';

/**
 * Registration input (DEC-019). Only these three fields exist; any additional property is
 * rejected by the global validation pipe.
 */
export class RegisterDto {
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsEmail({}, { message: 'Email không hợp lệ' })
  @MaxLength(320, { message: 'Email không được vượt quá 320 ký tự' })
  email!: string;

  @IsString({ message: 'Mật khẩu phải là chuỗi' })
  @MinLength(PASSWORD_MIN_LENGTH, {
    message: `Mật khẩu phải có ít nhất ${PASSWORD_MIN_LENGTH} ký tự`,
  })
  @MaxLength(PASSWORD_MAX_LENGTH, {
    message: `Mật khẩu không được vượt quá ${PASSWORD_MAX_LENGTH} ký tự`,
  })
  password!: string;

  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'Tên hiển thị phải là chuỗi' })
  @MinLength(1, { message: 'Tên hiển thị không được để trống' })
  @MaxLength(100, { message: 'Tên hiển thị không được vượt quá 100 ký tự' })
  displayName!: string;
}
