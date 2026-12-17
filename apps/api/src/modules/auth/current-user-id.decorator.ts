import { createParamDecorator, type ExecutionContext } from '@nestjs/common';

import { AppException, ERROR_CODES } from '../../common/http/error-codes';

import type { AuthenticatedRequest } from './access-token.guard';

/** Identity resolved by `AccessTokenGuard`; throws if the guard did not run. */
export const CurrentUserId = createParamDecorator(
  (_data: unknown, context: ExecutionContext): string => {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const userId = request.auth?.userId;

    if (!userId) {
      throw new AppException(ERROR_CODES.AUTHENTICATION_REQUIRED, 'Yêu cầu đăng nhập');
    }

    return userId;
  }
);
