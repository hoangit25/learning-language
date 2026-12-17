import { AppException, ERROR_CODES } from '../../common/http/error-codes';

import { OwnershipService } from './ownership.service';

describe('OwnershipService', () => {
  const service = new OwnershipService();

  it('recognises the owner', () => {
    expect(service.isOwner('u1', 'u1')).toBe(true);
    expect(() => service.assertOwner('u1', 'u1')).not.toThrow();
  });

  it('rejects a different user with PERMISSION_DENIED', () => {
    expect(service.isOwner('u1', 'u2')).toBe(false);

    const error = (() => {
      try {
        service.assertOwner('u1', 'u2');
        return null;
      } catch (thrown) {
        return thrown;
      }
    })();

    expect(error).toBeInstanceOf(AppException);
    expect((error as AppException).code).toBe(ERROR_CODES.PERMISSION_DENIED);
    expect((error as AppException).status).toBe(403);
    expect((error as AppException).message).not.toContain('u2');
  });
});
