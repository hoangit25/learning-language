import { type CanActivate, type ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { AppException, ERROR_CODES } from '../../common/http/error-codes';
import type { AuthenticatedRequest } from '../auth/access-token.guard';

import { AuthorizationService } from './authorization.service';
import { PERMISSIONS_KEY } from './require-permissions.decorator';

/**
 * Enforces `@RequirePermissions(...)` (P2-10). It expects `AccessTokenGuard` to have run
 * first and populated `request.auth.userId`; an endpoint without permission metadata is
 * allowed through so the guard can be applied per controller.
 *
 * All listed permissions must be held (deny by default otherwise).
 */
@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly authorization: AuthorizationService
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const required =
      this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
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

    const allowed = await this.authorization.hasAllPermissions(userId, required);

    if (!allowed) {
      throw new AppException(
        ERROR_CODES.PERMISSION_DENIED,
        'Bạn không có quyền thực hiện thao tác này'
      );
    }

    return true;
  }
}
