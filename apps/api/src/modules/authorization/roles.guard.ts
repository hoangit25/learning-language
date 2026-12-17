import { type CanActivate, type ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { AppException, ERROR_CODES } from '../../common/http/error-codes';
import type { AuthenticatedRequest } from '../auth/access-token.guard';

import { AuthorizationService } from './authorization.service';
import { ROLES_KEY } from './require-permissions.decorator';

/**
 * Enforces `@RequireRoles(...)` (P2-10): holding any listed role grants access.
 * Requires `AccessTokenGuard` to have populated `request.auth.userId`.
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly authorization: AuthorizationService
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const required =
      this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
        context.getHandler(),
        context.getClass(),
      ]) ?? [];

    if (required.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const userId = request.auth?.userId;

    if (!userId) {
      throw new AppException(ERROR_CODES.AUTHENTICATION_REQUIRED, 'Yêu cầu đăng nhập');
    }

    const access = await this.authorization.getAccess(userId);
    const allowed = access.roles.some((role) => required.includes(role));

    if (!allowed) {
      throw new AppException(
        ERROR_CODES.PERMISSION_DENIED,
        'Bạn không có quyền thực hiện thao tác này'
      );
    }

    return true;
  }
}
