import { createHash, randomBytes } from 'node:crypto';

/**
 * Session token helpers (DEC-018).
 *
 * Refresh tokens are opaque 256-bit values; only their SHA-256 hex digest is persisted.
 * Durations use the same `15m` / `7d` syntax as the JWT TTL variables.
 */
const DURATION_PATTERN = /^(\d+)(ms|s|m|h|d)$/;

const UNIT_MS: Record<string, number> = {
  ms: 1,
  s: 1_000,
  m: 60_000,
  h: 3_600_000,
  d: 86_400_000,
};

/** Converts a validated duration string into milliseconds; throws on anything unsupported. */
export function parseDurationMs(value: string): number {
  const match = DURATION_PATTERN.exec(value.trim());

  if (!match) {
    throw new Error(`Unsupported duration: ${value}`);
  }

  const milliseconds = Number(match[1]) * UNIT_MS[match[2]];

  if (!Number.isFinite(milliseconds) || milliseconds <= 0) {
    throw new Error(`Invalid duration: ${value}`);
  }

  return milliseconds;
}

/** New opaque refresh token: 32 random bytes, base64url encoded (43 characters). */
export function generateRefreshToken(): string {
  return randomBytes(32).toString('base64url');
}

/** Stable SHA-256 hex digest used as the stored representation of a refresh token. */
export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}
