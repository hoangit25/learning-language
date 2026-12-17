import { envSchema, type Env } from '@polyglot/shared-config';

/**
 * Server-side environment contract for the NestJS API.
 *
 * The schema itself lives in `@polyglot/shared-config` (P1-11), so api, ai-service
 * documentation and any future worker validate exactly the same variable names and
 * defaults. This module only adapts it to `ConfigModule.forRoot({ validate })`.
 */
export const apiEnvSchema = envSchema;

export type ApiEnv = Env;

/** Used as `ConfigModule.forRoot({ validate })`: throws on the first invalid configuration. */
export function validateApiEnv(config: Record<string, unknown>): ApiEnv {
  const result = envSchema.safeParse(config);

  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `${issue.path.join('.') || '(root)'}: ${issue.message}`)
      .join('\n');

    throw new Error(`Invalid API environment configuration:\n${problems}`);
  }

  return result.data;
}
