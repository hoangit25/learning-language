import { INestApplication, RequestMethod } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { AllExceptionsFilter } from './common/http/all-exceptions.filter';
import { requestIdMiddleware } from './common/http/request-id.middleware';
import { ResponseInterceptor } from './common/http/response.interceptor';
import { createValidationPipe } from './common/validation/validation';

export interface AppSetupOptions {
  apiPrefix?: string;
  corsOrigins?: string[];
}

export function parseCorsOrigins(value: string | undefined): string[] {
  return (value ?? 'http://localhost:3000')
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);
}

/**
 * Shared application wiring for `main.ts` and the e2e tests, so tested behaviour
 * is exactly the behaviour that ships.
 */
export function configureApp(app: INestApplication, options: AppSetupOptions = {}): void {
  const apiPrefix = options.apiPrefix ?? process.env.API_PREFIX ?? 'api/v1';
  const corsOrigins = options.corsOrigins ?? parseCorsOrigins(process.env.CORS_ORIGIN);

  app.setGlobalPrefix(apiPrefix, {
    exclude: [{ path: 'health', method: RequestMethod.GET }],
  });
  app.use(requestIdMiddleware);
  app.useGlobalPipes(createValidationPipe());
  app.useGlobalInterceptors(new ResponseInterceptor(app.get(Reflector)));
  app.useGlobalFilters(new AllExceptionsFilter());
  app.enableCors({
    origin: corsOrigins,
    // Credentials stay disabled until the session design (OD-AUTH-03) is approved in Phase 2.
    credentials: false,
  });
  app.enableShutdownHooks();
}
