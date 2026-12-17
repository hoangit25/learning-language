/**
 * E2E environment (P2-12). Jest `setupFiles` runs this before AppModule loads, so the
 * application validates and uses the dedicated test database, never the developer database.
 */
const FALLBACK_URL =
  'postgresql://postgres:postgres@localhost:5432/polyglot_academy_test?schema=public';

function deriveTestUrl(databaseUrl: string): string {
  const url = new URL(databaseUrl);
  url.pathname = '/polyglot_academy_test';
  return url.toString();
}

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL ??
  (process.env.DATABASE_URL ? deriveTestUrl(process.env.DATABASE_URL) : FALLBACK_URL);
process.env.JWT_SECRET = process.env.JWT_SECRET ?? 'e2e-only-jwt-secret-change-me-1234567890abc';
process.env.SWAGGER_ENABLED = 'false';
