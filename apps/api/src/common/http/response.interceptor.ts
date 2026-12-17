import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { map, type Observable } from 'rxjs';

import { isPaginatedResult } from '../pagination/pagination';

import { buildMeta, successResponse, type ResponseMeta } from './api-response';
import { getRequestId } from './request-id.middleware';
import { SKIP_ENVELOPE_KEY } from './skip-envelope.decorator';

/**
 * Wraps every controller result in the approved envelope (DEC-012).
 * A `{ items, pagination }` result is hoisted into `data` + `meta.pagination` (DEC-014).
 * Handlers marked with `@SkipEnvelope()` (operational endpoints) pass through untouched.
 */
@Injectable()
export class ResponseInterceptor implements NestInterceptor {
  constructor(private readonly reflector: Reflector) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const skip = this.reflector.getAllAndOverride<boolean>(SKIP_ENVELOPE_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (skip) {
      return next.handle();
    }

    const request = context.switchToHttp().getRequest<Request>();
    const requestId = getRequestId(request);

    return next.handle().pipe(
      map((payload: unknown) => {
        if (isPaginatedResult(payload)) {
          const meta: ResponseMeta = buildMeta(requestId, payload.pagination);

          return successResponse(payload.items, meta);
        }

        return successResponse(payload ?? null, buildMeta(requestId));
      })
    );
  }
}
