import { randomUUID } from 'node:crypto';

import type { NextFunction, Request, Response } from 'express';

export const REQUEST_ID_HEADER = 'x-request-id';

export interface RequestWithId extends Request {
  requestId?: string;
}

/**
 * Propagates a client-supplied correlation id (sanitised) or creates one.
 * The id is echoed in `meta.requestId` and in the response header so a log line
 * can be matched to a user-visible error (docs/15 section 6).
 */
export function requestIdMiddleware(
  request: Request,
  response: Response,
  next: NextFunction
): void {
  const incoming = request.headers[REQUEST_ID_HEADER];
  const candidate = Array.isArray(incoming) ? incoming[0] : incoming;
  const requestId =
    typeof candidate === 'string' && candidate.trim().length > 0 && candidate.length <= 128
      ? candidate.trim()
      : randomUUID();

  (request as RequestWithId).requestId = requestId;
  response.setHeader(REQUEST_ID_HEADER, requestId);
  next();
}

export function getRequestId(request: Request | undefined): string {
  return (request as RequestWithId | undefined)?.requestId ?? 'unknown';
}
