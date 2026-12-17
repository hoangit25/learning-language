import {
  COMMON_PASSWORDS,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  validatePassword,
} from './password-policy';

describe('validatePassword', () => {
  it('accepts a long passphrase with spaces, accents and Unicode', () => {
    expect(validatePassword('mật khẩu rất dài và an toàn')).toEqual([]);
    expect(validatePassword('a completely different pass phrase')).toEqual([]);
  });

  it('rejects a password below the minimum length', () => {
    const problems = validatePassword('short-pass');

    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain(`${PASSWORD_MIN_LENGTH}`);
  });

  it('counts Unicode code points instead of UTF-16 units', () => {
    const emoji = '😀'.repeat(PASSWORD_MIN_LENGTH);

    expect(Array.from(emoji)).toHaveLength(PASSWORD_MIN_LENGTH);
    expect(validatePassword(emoji)).toEqual([]);
  });

  it('rejects a password above the maximum length', () => {
    const problems = validatePassword('a'.repeat(PASSWORD_MAX_LENGTH + 1));

    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain(`${PASSWORD_MAX_LENGTH}`);
  });

  it('rejects a common password regardless of case and surrounding spaces', () => {
    const problems = validatePassword('  Password12345 ');

    expect(problems.join(' ')).toContain('phổ biến');
  });

  it('does not impose character-composition rules', () => {
    expect(validatePassword('aaaaaaaaaaaa')).toEqual([]);
  });

  it('ships a non-empty deny list', () => {
    expect(COMMON_PASSWORDS.size).toBeGreaterThan(0);
  });
});
