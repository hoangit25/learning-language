import { readCookie } from './cookies';

describe('readCookie', () => {
  it('returns null without a header or with no matching name', () => {
    expect(readCookie(undefined, 'refresh_token')).toBeNull();
    expect(readCookie('', 'refresh_token')).toBeNull();
    expect(readCookie('other=value', 'refresh_token')).toBeNull();
  });

  it('reads the value between other cookies', () => {
    expect(readCookie('a=1; refresh_token=abc123; b=2', 'refresh_token')).toBe('abc123');
  });

  it('decodes percent-encoded values and tolerates malformed encoding', () => {
    expect(readCookie('refresh_token=a%20b', 'refresh_token')).toBe('a b');
    expect(readCookie('refresh_token=100%', 'refresh_token')).toBe('100%');
  });

  it('ignores segments without a value and keeps empty values', () => {
    expect(readCookie('flag; refresh_token=', 'refresh_token')).toBe('');
  });
});
