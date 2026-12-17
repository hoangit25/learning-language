import { Injectable } from '@nestjs/common';

import { AppException, ERROR_CODES } from '../../common/http/error-codes';
import { OwnershipService } from '../authorization/ownership.service';

import type { UpdateProfileDto } from './dto/update-profile.dto';
import type { PublicUser } from './user.types';
import { UsersRepository } from './users.repository';

const SESSION_EXPIRED_MESSAGE = 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại';

/** Self-service profile operations; the caller identity always comes from the token. */
@Injectable()
export class UsersService {
  constructor(
    private readonly users: UsersRepository,
    private readonly ownership: OwnershipService
  ) {}

  async getMe(userId: string): Promise<PublicUser> {
    const user = await this.users.findPublicById(userId);

    if (!user) {
      throw new AppException(ERROR_CODES.SESSION_EXPIRED, SESSION_EXPIRED_MESSAGE);
    }

    return user;
  }

  async updateMe(userId: string, input: UpdateProfileDto): Promise<PublicUser> {
    // A user may only change their own profile; admins get a separate guarded surface later.
    this.ownership.assertOwner(userId, userId);

    const updated = await this.users.updateDisplayName(userId, input.displayName);

    if (!updated) {
      throw new AppException(ERROR_CODES.SESSION_EXPIRED, SESSION_EXPIRED_MESSAGE);
    }

    return this.getMe(userId);
  }
}
