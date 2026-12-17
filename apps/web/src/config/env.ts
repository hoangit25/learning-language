/**
 * Browser configuration for the learner web application.
 *
 * Only Vite `VITE_*` variables are exposed to the browser. Server-only configuration
 * (DATABASE_URL, JWT_SECRET, VNPAY_*, provider keys) must never be read here;
 * `@polyglot/shared-config` validates server-side environment variables and must
 * not be imported by frontend code.
 */

const DEFAULT_API_BASE_URL = '/api/v1';
const DEFAULT_APP_NAME = 'Polyglot Academy';

function readApiBaseUrl(): string {
  const value = import.meta.env.VITE_API_BASE_URL;

  if (typeof value === 'string' && value.trim().length > 0) {
    return value.trim();
  }

  return DEFAULT_API_BASE_URL;
}

function readAppName(): string {
  const value = import.meta.env.VITE_APP_NAME;

  if (typeof value === 'string' && value.trim().length > 0) {
    return value.trim();
  }

  return DEFAULT_APP_NAME;
}

export const env = {
  apiBaseUrl: readApiBaseUrl(),
  appName: readAppName(),
  isDevelopment: import.meta.env.DEV,
  isProduction: import.meta.env.PROD,
} as const;
