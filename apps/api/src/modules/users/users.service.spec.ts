import { AppException, ERROR_CODES } from '../../common/http/error-codes';
import type { OwnershipService } from '../authorization/ownership.service';

import type { PublicUser } from './user.types';
import { UsersRepository } from './users.repository';
import { UsersService } from './users.service';

const publicUser: PublicUser = {
  id: 'u1',
  email: 'lan@example.com',
  displayName: 'Lan',
  isActive: true,
  lastLoginAt: null,
  createdAt: new Date('2026-12-17T00:00:00.000Z'),
  updatedAt: new Date('2026-12-17T00:00:00.000Z'),
};

describe('UsersService', () => {
  const findPublicById = jest.fn();
  const updateDisplayName = jest.fn();
  const assertOwner = jest.fn();
  let service: UsersService;

  beforeEach(() => {
    findPublicById.mockReset().mockResolvedValue(publicUser);
    updateDisplayName.mockReset().mockResolvedValue(true);
    assertOwner.mockReset();

    service = new UsersService(
      { findPublicById, updateDisplayName } as unknown as UsersRepository,
      { assertOwner } as unknown as OwnershipService
    );
  });

  it('returns the authenticated profile', async () => {
    await expect(service.getMe('u1')).resolves.toEqual(publicUser);
    expect(findPublicById).toHaveBeenCalledWith('u1');
  });

  it('treats a vanished or deleted account as an expired session', async () => {
    findPublicById.mockResolvedValue(null);

    const error = await service.getMe('u1').catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.SESSION_EXPIRED);
  });

  it('checks ownership before updating the profile', async () => {
    await expect(service.updateMe('u1', { displayName: 'Lan mới' })).resolves.toEqual(publicUser);

    expect(assertOwner).toHaveBeenCalledWith('u1', 'u1');
    expect(updateDisplayName).toHaveBeenCalledWith('u1', 'Lan mới');
  });

  it('rejects the update when the account is gone', async () => {
    updateDisplayName.mockResolvedValue(false);

    const error = await service
      .updateMe('u1', { displayName: 'Lan mới' })
      .catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.SESSION_EXPIRED);
    expect(findPublicById).not.toHaveBeenCalled();
  });
});
