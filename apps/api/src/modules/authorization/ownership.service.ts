import { Injectable } from '@nestjs/common';

import { AppException, ERROR_CODES } from '../../common/http/error-codes';

/**
 * Reusable ownership policy (P2-11). Resource-specific checks (enrollments, attempts,
 * courses) compose this with their own lookups when those domains exist.
 */
@Injectable()
export class OwnershipService {
  isOwner(actorUserId: string, ownerUserId: string): boolean {
    return actorUserId === ownerUserId;
  }

  assertOwner(actorUserId: string, ownerUserId: string): void {
    if (!this.isOwner(actorUserId, ownerUserId)) {
      throw new AppException(
        ERROR_CODES.PERMISSION_DENIED,
        'Bạn không có quyền truy cập tài nguyên này'
      );
    }
  }
}
