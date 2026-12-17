/**
 * Password policy approved for P2-03 (DEC-020).
 *
 * Follows NIST SP 800-63B: length is the primary control, character-composition rules are
 * not imposed, Unicode and spaces are allowed, and a short internal list rejects the most
 * common passwords. No external breach-list service is called.
 */
export const PASSWORD_MIN_LENGTH = 12;
export const PASSWORD_MAX_LENGTH = 128;

/** Lowercased comparison set; only entries of realistic length add value, but short ones stay for clarity. */
export const COMMON_PASSWORDS: ReadonlySet<string> = new Set([
  '123456',
  '123456789',
  '1234567890',
  '123456789012',
  'abc123456789',
  'abcd12345678',
  'admin1234567',
  'baseball1234',
  'iloveyou1234',
  'letmein12345',
  'matkhau12345',
  'monkey123456',
  'passw0rd1234',
  'password',
  'password1',
  'password12',
  'password123',
  'password1234',
  'password12345',
  'princess1234',
  'qwerty123456',
  'qwertyuiop12',
  'sunshine1234',
  'trustno12345',
  'welcome12345',
]);

/**
 * Returns every violation so the client can fix everything at once. An empty array means
 * the password is acceptable. Length counts Unicode code points, not UTF-16 units.
 */
export function validatePassword(password: string): string[] {
  const problems: string[] = [];
  const length = Array.from(password).length;

  if (length < PASSWORD_MIN_LENGTH) {
    problems.push(`Mật khẩu phải có ít nhất ${PASSWORD_MIN_LENGTH} ký tự`);
  }

  if (length > PASSWORD_MAX_LENGTH) {
    problems.push(`Mật khẩu không được vượt quá ${PASSWORD_MAX_LENGTH} ký tự`);
  }

  if (COMMON_PASSWORDS.has(password.trim().toLowerCase())) {
    problems.push('Mật khẩu quá phổ biến, vui lòng chọn mật khẩu khác');
  }

  return problems;
}
