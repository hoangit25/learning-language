import { IsString, MaxLength, MinLength } from 'class-validator';

import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '../password/password-policy';

export class ResetPasswordDto {
  @IsString({ message: 'Token không hợp lệ' })
  @MinLength(20, { message: 'Token không hợp lệ' })
  @MaxLength(200, { message: 'Token không hợp lệ' })
  token!: string;

  @IsString({ message: 'Mật khẩu phải là chuỗi' })
  @MinLength(PASSWORD_MIN_LENGTH, {
    message: `Mật khẩu phải có ít nhất ${PASSWORD_MIN_LENGTH} ký tự`,
  })
  @MaxLength(PASSWORD_MAX_LENGTH, {
    message: `Mật khẩu không được vượt quá ${PASSWORD_MAX_LENGTH} ký tự`,
  })
  password!: string;
}
