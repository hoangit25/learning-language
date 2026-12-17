/**
 * Shared configuration for Polyglot Academy.
 *
 * This package is the single source of truth for server-side environment validation.
 * It is consumed two ways:
 * - frontends resolve `src/index.ts` through a Vite alias (source, tree-shaken);
 * - the NestJS API consumes the compiled `dist/` output (CommonJS), so run
 *   `pnpm build:packages` before typechecking or starting the API.
 *
 * Never import this package from browser runtime code: it validates server secrets.
 */

import { z } from 'zod';

/** Strict boolean parsing; `z.coerce.boolean()` would turn the string "false" into true. */
const booleanFromString = (defaultValue: 'true' | 'false') =>
  z
    .enum(['true', 'false'])
    .default(defaultValue)
    .transform((value) => value === 'true');

// ============================================
// Environment Schema
// ============================================

export const envSchema = z.object({
  // Application
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  APP_NAME: z.string().default('Polyglot Academy'),
  APP_VERSION: z.string().default('0.0.0'),
  APP_URL: z.string().url().default('http://localhost:3000'),
  API_URL: z.string().url().default('http://localhost:4000'),
  AI_SERVICE_URL: z.string().url().default('http://localhost:8000'),

  // HTTP server (NestJS)
  PORT: z.coerce.number().int().positive().default(4000),
  API_PREFIX: z.string().default('api/v1'),
  SWAGGER_ENABLED: booleanFromString('true'),

  // Database
  DATABASE_URL: z.string().url(),
  DATABASE_POOL_SIZE: z.coerce.number().int().positive().default(10),
  DATABASE_SSL: booleanFromString('false'),

  // Redis
  REDIS_URL: z.string().url().default('redis://localhost:6379'),
  REDIS_TLS: booleanFromString('false'),

  // Authentication
  JWT_SECRET: z.string().min(32),
  JWT_ACCESS_TOKEN_TTL: z
    .string()
    .regex(/^\d+(ms|s|m|h|d)$/, 'Use a duration such as 15m, 1h or 7d')
    .default('15m'),
  JWT_REFRESH_TOKEN_TTL: z
    .string()
    .regex(/^\d+(ms|s|m|h|d)$/, 'Use a duration such as 15m, 1h or 7d')
    .default('7d'),

  // Password hashing (Argon2id - DEC-009)
  ARGON2_MEMORY_COST: z.coerce.number().int().positive().default(19456),
  ARGON2_TIME_COST: z.coerce.number().int().positive().default(2),
  ARGON2_PARALLELISM: z.coerce.number().int().positive().default(1),
  ARGON2_HASH_LENGTH: z.coerce.number().int().positive().default(32),

  // Password recovery (DEC-021): single-use token lifetime.
  PASSWORD_RESET_TOKEN_TTL: z
    .string()
    .regex(/^\d+(ms|s|m|h|d)$/, 'Use a duration such as 15m, 1h or 7d')
    .default('15m'),

  // Email (for password reset, notifications)
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().positive().optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  SMTP_FROM: z.string().email().optional(),

  // VNPay
  VNPAY_TMN_CODE: z.string().optional(),
  VNPAY_HASH_SECRET: z.string().optional(),
  VNPAY_URL: z.string().url().optional(),
  VNPAY_RETURN_URL: z.string().url().optional(),
  VNPAY_IPN_URL: z.string().url().optional(),

  // AI Service
  OPENROUTER_API_KEY: z.string().optional(),
  OPENROUTER_BASE_URL: z.string().url().default('https://openrouter.ai/api/v1'),
  AI_DEFAULT_MODEL: z.string().default('openai/gpt-4o-mini'),
  AI_MAX_TOKENS: z.coerce.number().int().positive().default(4096),
  AI_TEMPERATURE: z.coerce.number().min(0).max(2).default(0.7),
  AI_TIMEOUT_MS: z.coerce.number().int().positive().default(30000),
  AI_MAX_RETRIES: z.coerce.number().int().nonnegative().default(3),

  // File Storage
  STORAGE_TYPE: z.enum(['local', 's3', 'gcs', 'azure']).default('local'),
  STORAGE_LOCAL_PATH: z.string().default('./uploads'),
  STORAGE_S3_BUCKET: z.string().optional(),
  STORAGE_S3_REGION: z.string().optional(),
  STORAGE_S3_ACCESS_KEY: z.string().optional(),
  STORAGE_S3_SECRET_KEY: z.string().optional(),
  STORAGE_CDN_URL: z.string().url().optional(),

  // Logging
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
  LOG_PRETTY: booleanFromString('true'),

  // Rate Limiting
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(900000), // 15 minutes
  RATE_LIMIT_MAX_REQUESTS: z.coerce.number().int().positive().default(100),

  // CORS
  CORS_ORIGIN: z.string().default('http://localhost:3000'),
  // Credentials stay disabled until the session design (OD-AUTH-03) is approved.
  CORS_CREDENTIALS: booleanFromString('false'),

  // Feature Flags
  FEATURE_AI_ENABLED: booleanFromString('true'),
  FEATURE_PAYMENT_ENABLED: booleanFromString('true'),
  FEATURE_REGISTRATION_ENABLED: booleanFromString('true'),
});

export type Env = z.infer<typeof envSchema>;

// ============================================
// Configuration Object
// ============================================

let cachedEnv: Env | null = null;

export function getEnv(): Env {
  if (cachedEnv) {
    return cachedEnv;
  }

  const result = envSchema.safeParse(process.env);

  if (!result.success) {
    const errors = result.error.flatten().fieldErrors;
    const errorMessages = Object.entries(errors)
      .map(([field, messages]) => `${field}: ${messages.join(', ')}`)
      .join('\n');
    throw new Error(`Environment validation failed:\n${errorMessages}`);
  }

  cachedEnv = result.data;
  return cachedEnv;
}

export function validateEnv(): Env {
  return getEnv();
}

// ============================================
// Typed Configuration Accessors
// ============================================

export const config = {
  get app() {
    const env = getEnv();
    return {
      name: env.APP_NAME,
      version: env.APP_VERSION,
      url: env.APP_URL,
      apiUrl: env.API_URL,
      aiServiceUrl: env.AI_SERVICE_URL,
      nodeEnv: env.NODE_ENV,
      isDevelopment: env.NODE_ENV === 'development',
      isProduction: env.NODE_ENV === 'production',
      isTest: env.NODE_ENV === 'test',
    };
  },

  get database() {
    const env = getEnv();
    return {
      url: env.DATABASE_URL,
      poolSize: env.DATABASE_POOL_SIZE,
      ssl: env.DATABASE_SSL,
    };
  },

  get redis() {
    const env = getEnv();
    return {
      url: env.REDIS_URL,
      tls: env.REDIS_TLS,
    };
  },

  get auth() {
    const env = getEnv();
    return {
      jwtSecret: env.JWT_SECRET,
      accessTokenTtl: env.JWT_ACCESS_TOKEN_TTL,
      refreshTokenTtl: env.JWT_REFRESH_TOKEN_TTL,
      argon2: {
        memoryCost: env.ARGON2_MEMORY_COST,
        timeCost: env.ARGON2_TIME_COST,
        parallelism: env.ARGON2_PARALLELISM,
        hashLength: env.ARGON2_HASH_LENGTH,
      },
    };
  },

  get email() {
    const env = getEnv();
    return {
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      user: env.SMTP_USER,
      pass: env.SMTP_PASS,
      from: env.SMTP_FROM,
      isConfigured: !!(env.SMTP_HOST && env.SMTP_PORT && env.SMTP_USER && env.SMTP_PASS),
    };
  },

  get vnpay() {
    const env = getEnv();
    return {
      tmnCode: env.VNPAY_TMN_CODE,
      hashSecret: env.VNPAY_HASH_SECRET,
      url: env.VNPAY_URL,
      returnUrl: env.VNPAY_RETURN_URL,
      ipnUrl: env.VNPAY_IPN_URL,
      isConfigured: !!(env.VNPAY_TMN_CODE && env.VNPAY_HASH_SECRET && env.VNPAY_URL),
    };
  },

  get ai() {
    const env = getEnv();
    return {
      apiKey: env.OPENROUTER_API_KEY,
      baseUrl: env.OPENROUTER_BASE_URL,
      defaultModel: env.AI_DEFAULT_MODEL,
      maxTokens: env.AI_MAX_TOKENS,
      temperature: env.AI_TEMPERATURE,
      timeoutMs: env.AI_TIMEOUT_MS,
      maxRetries: env.AI_MAX_RETRIES,
      isConfigured: !!env.OPENROUTER_API_KEY,
    };
  },

  get storage() {
    const env = getEnv();
    return {
      type: env.STORAGE_TYPE,
      localPath: env.STORAGE_LOCAL_PATH,
      s3Bucket: env.STORAGE_S3_BUCKET,
      s3Region: env.STORAGE_S3_REGION,
      s3AccessKey: env.STORAGE_S3_ACCESS_KEY,
      s3SecretKey: env.STORAGE_S3_SECRET_KEY,
      cdnUrl: env.STORAGE_CDN_URL,
    };
  },

  get logging() {
    const env = getEnv();
    return {
      level: env.LOG_LEVEL,
      pretty: env.LOG_PRETTY,
    };
  },

  get rateLimit() {
    const env = getEnv();
    return {
      windowMs: env.RATE_LIMIT_WINDOW_MS,
      maxRequests: env.RATE_LIMIT_MAX_REQUESTS,
    };
  },

  get cors() {
    const env = getEnv();
    return {
      origin: env.CORS_ORIGIN,
      credentials: env.CORS_CREDENTIALS,
    };
  },

  get features() {
    const env = getEnv();
    return {
      aiEnabled: env.FEATURE_AI_ENABLED,
      paymentEnabled: env.FEATURE_PAYMENT_ENABLED,
      registrationEnabled: env.FEATURE_REGISTRATION_ENABLED,
    };
  },
};

// ============================================
// Constants
// ============================================

export const CONSTANTS = {
  // Pagination
  DEFAULT_PAGE: 1,
  DEFAULT_PAGE_SIZE: 20,
  MAX_PAGE_SIZE: 100,

  // JWT
  JWT_ISSUER: 'polyglot-academy',
  JWT_AUDIENCE: 'polyglot-academy-users',

  // Cookies
  REFRESH_TOKEN_COOKIE_NAME: 'refresh_token',
  REFRESH_TOKEN_COOKIE_PATH: '/api/v1/auth',
  REFRESH_TOKEN_COOKIE_OPTIONS: {
    httpOnly: true,
    secure: true,
    sameSite: 'lax' as const,
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  },

  // Headers
  REQUEST_ID_HEADER: 'x-request-id',
  CORRELATION_ID_HEADER: 'x-correlation-id',

  // API
  API_VERSION: 'v1',
  API_PREFIX: '/api/v1',

  // Roles
  ROLES: {
    STUDENT: 'STUDENT',
    CONTENT_EDITOR: 'CONTENT_EDITOR',
    CONTENT_REVIEWER: 'CONTENT_REVIEWER',
    ADMIN: 'ADMIN',
    SUPER_ADMIN: 'SUPER_ADMIN',
  } as const,

  // Permissions
  PERMISSIONS: {
    // User
    USER_READ_SELF: 'user.read.self',
    USER_UPDATE_SELF: 'user.update.self',
    USER_READ_ANY: 'user.read.any',
    USER_UPDATE_ANY: 'user.update.any',
    USER_DELETE_ANY: 'user.delete.any',
    USER_MANAGE_ROLES: 'user.manage.roles',

    // Course
    COURSE_READ_PUBLISHED: 'course.read.published',
    COURSE_READ_ANY: 'course.read.any',
    COURSE_CREATE: 'course.create',
    COURSE_UPDATE: 'course.update',
    COURSE_DELETE: 'course.delete',
    COURSE_PUBLISH: 'course.publish',

    // Content
    CONTENT_CREATE: 'content.create',
    CONTENT_UPDATE: 'content.update',
    CONTENT_SUBMIT_REVIEW: 'content.submit_review',
    CONTENT_REVIEW: 'content.review',
    CONTENT_PUBLISH: 'content.publish',

    // Payment
    PAYMENT_READ: 'payment.read',
    PAYMENT_MANAGE: 'payment.manage',

    // Subscription
    SUBSCRIPTION_READ: 'subscription.read',
    SUBSCRIPTION_MANAGE: 'subscription.manage',

    // AI
    AI_USE: 'ai.use',
    AI_MANAGE_QUOTA: 'ai.manage.quota',

    // Audit
    AUDIT_READ: 'audit.read',

    // System
    SYSTEM_CONFIG: 'system.config',
    ROLE_MANAGE: 'role.manage',
  } as const,

  // Course Status
  COURSE_STATUS: {
    DRAFT: 'DRAFT',
    IN_REVIEW: 'IN_REVIEW',
    APPROVED: 'APPROVED',
    PUBLISHED: 'PUBLISHED',
    ARCHIVED: 'ARCHIVED',
  } as const,

  // Exercise Types
  EXERCISE_TYPES: {
    MULTIPLE_CHOICE: 'MULTIPLE_CHOICE',
    FILL_IN_BLANK: 'FILL_IN_BLANK',
    MATCHING: 'MATCHING',
    ORDERING: 'ORDERING',
    TRUE_FALSE: 'TRUE_FALSE',
    SHORT_ANSWER: 'SHORT_ANSWER',
    LISTENING: 'LISTENING',
    SPEAKING: 'SPEAKING',
    WRITING: 'WRITING',
  } as const,

  // Enrollment Status
  ENROLLMENT_STATUS: {
    ACTIVE: 'ACTIVE',
    COMPLETED: 'COMPLETED',
    DROPPED: 'DROPPED',
    EXPIRED: 'EXPIRED',
  } as const,

  // Subscription Status
  SUBSCRIPTION_STATUS: {
    ACTIVE: 'ACTIVE',
    CANCELLED: 'CANCELLED',
    EXPIRED: 'EXPIRED',
    PAST_DUE: 'PAST_DUE',
    TRIAL: 'TRIAL',
  } as const,

  // Order Status
  ORDER_STATUS: {
    PENDING: 'PENDING',
    PAID: 'PAID',
    FAILED: 'FAILED',
    REFUNDED: 'REFUNDED',
    CANCELLED: 'CANCELLED',
  } as const,

  // Payment Status
  PAYMENT_STATUS: {
    SUCCESS: 'SUCCESS',
    FAILED: 'FAILED',
    PENDING: 'PENDING',
  } as const,

  // VNPay Response Codes
  VNPAY_RESPONSE_CODES: {
    SUCCESS: '00',
    PENDING: '01',
    FAILED: '99',
  } as const,

  // AI Request Types
  AI_REQUEST_TYPES: {
    CHAT: 'chat',
    EXPLAIN_GRAMMAR: 'explain_grammar',
    EXPLAIN_VOCABULARY: 'explain_vocabulary',
    EXPLAIN_EXERCISE: 'explain_exercise',
    GENERATE_PRACTICE: 'generate_practice',
    WRITING_FEEDBACK: 'writing_feedback',
    CONVERSATION_PRACTICE: 'conversation_practice',
  } as const,
} as const;

// ============================================
// Utility Functions
// ============================================

export function buildApiUrl(path: string): string {
  const { apiUrl } = config.app;
  return `${apiUrl}${CONSTANTS.API_PREFIX}${path}`;
}

export function buildAppUrl(path: string): string {
  const { url } = config.app;
  return `${url}${path}`;
}

export function isAuthorized(permissions: string[], requiredPermission: string): boolean {
  return permissions.includes(requiredPermission);
}

export function hasRole(roles: string[], requiredRole: string): boolean {
  return roles.includes(requiredRole);
}

export function hasAnyRole(roles: string[], requiredRoles: string[]): boolean {
  return requiredRoles.some((role) => roles.includes(role));
}
