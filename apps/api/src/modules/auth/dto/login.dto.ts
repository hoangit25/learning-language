import { Transform } from 'class-transformer';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

import { PASSWORD_MAX_LENGTH } from '../password/password-policy';

/**
 * Login input. The password policy is applied at registration only (DEC-020), so login
 * just requires a non-empty string within the storage bound.
 */
export class LoginDto {
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsEmail({}, { message: 'Email không hợp lệ' })
  @MaxLength(320, { message: 'Email không được vượt quá 320 ký tự' })
  email!: string;

  @IsString({ message: 'Mật khẩu phải là chuỗi' })
  @MinLength(1, { message: 'Mật khẩu không được để trống' })
  @MaxLength(PASSWORD_MAX_LENGTH, {
    message: `Mật khẩu không được vượt quá ${PASSWORD_MAX_LENGTH} ký tự`,
  })
  password!: string;
}
