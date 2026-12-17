import { validateApiEnv } from './env.validation';

const baseConfig = {
  DATABASE_URL: 'postgresql://postgres:postgres@localhost:5432/polyglot_academy?schema=public',
  JWT_SECRET: 'a'.repeat(32),
};

describe('API environment validation', () => {
  it('applies the documented defaults', () => {
    const env = validateApiEnv(baseConfig);

    expect(env.PORT).toBe(4000);
    expect(env.API_PREFIX).toBe('api/v1');
    expect(env.CORS_ORIGIN).toBe('http://localhost:3000');
    expect(env.REDIS_URL).toBe('redis://localhost:6379');
    expect(env.REDIS_TLS).toBe(false);
    expect(env.SWAGGER_ENABLED).toBe(true);
    expect(env.ARGON2_MEMORY_COST).toBe(19456);
    expect(env.ARGON2_TIME_COST).toBe(2);
    expect(env.AI_SERVICE_URL).toBe('http://localhost:8000');
  });

  it('rejects a missing DATABASE_URL', () => {
    expect(() => validateApiEnv({ JWT_SECRET: 'a'.repeat(32) })).toThrow(/DATABASE_URL/);
  });

  it('rejects a JWT secret shorter than 32 characters', () => {
    expect(() => validateApiEnv({ ...baseConfig, JWT_SECRET: 'too-short' })).toThrow(/JWT_SECRET/);
  });

  it('rejects an invalid REDIS_URL', () => {
    expect(() => validateApiEnv({ ...baseConfig, REDIS_URL: 'not-a-url' })).toThrow(/REDIS_URL/);
  });

  it('parses boolean flags instead of trusting JS truthiness', () => {
    const env = validateApiEnv({ ...baseConfig, REDIS_TLS: 'true', SWAGGER_ENABLED: 'false' });

    expect(env.REDIS_TLS).toBe(true);
    expect(env.SWAGGER_ENABLED).toBe(false);
  });

  it('rejects a token TTL that is not a supported duration', () => {
    expect(() => validateApiEnv({ ...baseConfig, JWT_ACCESS_TOKEN_TTL: '15 minutes' })).toThrow(
      /JWT_ACCESS_TOKEN_TTL/
    );
    expect(() => validateApiEnv({ ...baseConfig, JWT_REFRESH_TOKEN_TTL: '1w' })).toThrow(
      /JWT_REFRESH_TOKEN_TTL/
    );
  });
});
