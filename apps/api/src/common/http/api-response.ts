import type { ErrorCode, FieldError } from './error-codes';

/** API version reported in `meta.version`. */
export const API_VERSION = 'v1';

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface ResponseMeta {
  requestId: string;
  timestamp: string;
  version: string;
  pagination?: PaginationMeta;
}

export interface ApiErrorBody {
  code: ErrorCode;
  message: string;
  details: FieldError[] | null;
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  error: null;
  meta: ResponseMeta;
}

export interface ApiErrorResponse {
  success: false;
  data: null;
  error: ApiErrorBody;
  meta: ResponseMeta;
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;

export function buildMeta(requestId: string, pagination?: PaginationMeta): ResponseMeta {
  const meta: ResponseMeta = {
    requestId,
    timestamp: new Date().toISOString(),
    version: API_VERSION,
  };

  if (pagination) {
    meta.pagination = pagination;
  }

  return meta;
}

export function successResponse<T>(data: T, meta: ResponseMeta): ApiSuccessResponse<T> {
  return { success: true, data, error: null, meta };
}

export function errorResponse(
  code: ErrorCode,
  message: string,
  details: FieldError[] | null,
  meta: ResponseMeta
): ApiErrorResponse {
  return { success: false, data: null, error: { code, message, details }, meta };
}
