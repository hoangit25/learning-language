import { generateRefreshToken, hashToken, parseDurationMs } from './auth.tokens';

describe('parseDurationMs', () => {
  it.each([
    ['500ms', 500],
    ['30s', 30_000],
    ['15m', 900_000],
    ['2h', 7_200_000],
    ['7d', 604_800_000],
  ])('parses %s', (input, expected) => {
    expect(parseDurationMs(input)).toBe(expected);
  });

  it('tolerates surrounding whitespace', () => {
    expect(parseDurationMs(' 15m ')).toBe(900_000);
  });

  it.each(['15 minutes', '1w', '-5m', '0m', ''])('rejects %s', (input) => {
    expect(() => parseDurationMs(input)).toThrow(/duration/i);
  });
});

describe('refresh token helpers', () => {
  it('generates unique 43-character base64url tokens', () => {
    const first = generateRefreshToken();
    const second = generateRefreshToken();

    expect(first).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(first).not.toBe(second);
  });

  it('hashes deterministically to a 64-character hex digest', () => {
    const digest = hashToken('opaque-token');

    expect(digest).toMatch(/^[0-9a-f]{64}$/);
    expect(hashToken('opaque-token')).toBe(digest);
    expect(hashToken('opaque-token-2')).not.toBe(digest);
  });
});
