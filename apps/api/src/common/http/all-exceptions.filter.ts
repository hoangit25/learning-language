import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import type { Request, Response } from 'express';

import { buildMeta, errorResponse, type ApiErrorResponse } from './api-response';
import {
  AppException,
  ERROR_CODES,
  STATUS_TO_ERROR_CODE,
  isErrorCode,
  type ErrorCode,
  type FieldError,
} from './error-codes';
import { getRequestId } from './request-id.middleware';

interface ResolvedError {
  status: number;
  code: ErrorCode;
  message: string;
  details: FieldError[] | null;
}

const SAFE_MESSAGES: Readonly<Record<ErrorCode, string>> = {
  VALIDATION_ERROR: 'Request validation failed',
  AUTHENTICATION_REQUIRED: 'Authentication is required',
  INVALID_CREDENTIALS: 'Invalid credentials',
  SESSION_EXPIRED: 'Session expired or revoked',
  PERMISSION_DENIED: 'You do not have permission to perform this action',
  RESOURCE_NOT_FOUND: 'Resource not found',
  RESOURCE_CONFLICT: 'Resource conflict',
  RATE_LIMITED: 'Too many requests',
  QUOTA_EXCEEDED: 'Quota exceeded',
  PAYMENT_VERIFICATION_FAILED: 'Payment verification failed',
  EXTERNAL_PROVIDER_ERROR: 'External provider error',
  EXTERNAL_PROVIDER_TIMEOUT: 'External provider timed out',
  SERVICE_UNAVAILABLE: 'Service temporarily unavailable',
  INTERNAL_SERVER_ERROR: 'Internal server error',
};

function extractCode(payload: unknown): ErrorCode | null {
  if (typeof payload === 'object' && payload !== null && 'code' in payload) {
    const code = (payload as { code: unknown }).code;

    return isErrorCode(code) ? code : null;
  }

  return null;
}

function extractMessage(payload: unknown, code: ErrorCode): string {
  if (typeof payload === 'object' && payload !== null && 'message' in payload) {
    const message = (payload as { message: unknown }).message;

    if (typeof message === 'string' && message.trim().length > 0 && message.length <= 300) {
      return message;
    }
  }

  return SAFE_MESSAGES[code];
}

function extractDetails(payload: unknown): FieldError[] | null {
  if (typeof payload === 'object' && payload !== null && 'details' in payload) {
    const details = (payload as { details: unknown }).details;

    if (Array.isArray(details)) {
      return details.filter(
        (entry): entry is FieldError =>
          typeof entry === 'object' &&
          entry !== null &&
          typeof (entry as FieldError).field === 'string' &&
          typeof (entry as FieldError).message === 'string'
      );
    }
  }

  return null;
}

/**
 * Maps any thrown value onto the approved error envelope (DEC-012/DEC-013).
 * Framework and library messages are never returned to clients; only messages that
 * come with an explicit approved code are surfaced.
 */
export function resolveError(exception: unknown): ResolvedError {
  if (exception instanceof AppException) {
    return {
      status: exception.status,
      code: exception.code,
      message: exception.message,
      details: exception.details,
    };
  }

  if (exception instanceof HttpException) {
    const status = exception.getStatus();
    const payload = exception.getResponse();
    const explicitCode = extractCode(payload);
    const code = explicitCode ?? STATUS_TO_ERROR_CODE[status] ?? ERROR_CODES.INTERNAL_SERVER_ERROR;

    return {
      status,
      code,
      message: explicitCode ? extractMessage(payload, code) : SAFE_MESSAGES[code],
      details: explicitCode ? extractDetails(payload) : null,
    };
  }

  return {
    status: 500,
    code: ERROR_CODES.INTERNAL_SERVER_ERROR,
    message: SAFE_MESSAGES[ERROR_CODES.INTERNAL_SERVER_ERROR],
    details: null,
  };
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const context = host.switchToHttp();
    const request = context.getRequest<Request>();
    const response = context.getResponse<Response>();

    const resolved = resolveError(exception);
    const requestId = getRequestId(request);
    const route = `${request.method} ${request.originalUrl ?? request.url}`;

    if (resolved.status >= 500) {
      const stack = exception instanceof Error ? exception.stack : undefined;

      this.logger.error(`${route} requestId=${requestId} code=${resolved.code}`, stack);
    } else {
      this.logger.warn(`${route} requestId=${requestId} code=${resolved.code}`);
    }

    const body: ApiErrorResponse = errorResponse(
      resolved.code,
      resolved.message,
      resolved.details,
      buildMeta(requestId)
    );

    response.status(resolved.status).json(body);
  }
}
