import axios from 'axios';

import { env } from '../config/env';

/**
 * Shared HTTP client for the NestJS API (`/api/v1`).
 *
 * Authentication is added in Phase 2 (P2-04); this client intentionally sets no
 * credentials or authorization headers yet.
 */
export const apiClient = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: 15_000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

/** Normalises an API error into a user-safe Vietnamese message. */
export function describeApiError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status;

    if (status === 401) {
      return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
    }

    if (status === 403) {
      return 'Bạn không có quyền thực hiện thao tác này.';
    }

    if (status === 404) {
      return 'Không tìm thấy dữ liệu yêu cầu.';
    }

    if (status !== undefined && status >= 500) {
      return 'Máy chủ đang gặp sự cố. Vui lòng thử lại sau.';
    }

    if (error.code === 'ECONNABORTED') {
      return 'Yêu cầu mất quá nhiều thời gian. Vui lòng thử lại.';
    }
  }

  return 'Không thể kết nối máy chủ. Vui lòng kiểm tra kết nối và thử lại.';
}
