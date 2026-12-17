import { AuthorizationRepository } from './authorization.repository';
import { AuthorizationService } from './authorization.service';

describe('AuthorizationService', () => {
  const findAccess = jest.fn();
  const assignRole = jest.fn();
  const removeRole = jest.fn();
  let service: AuthorizationService;

  beforeEach(() => {
    findAccess.mockReset().mockResolvedValue({
      roles: ['STUDENT'],
      permissions: ['ai.use', 'user.read.self'],
    });
    assignRole.mockReset().mockResolvedValue(true);
    removeRole.mockReset().mockResolvedValue(true);

    service = new AuthorizationService({
      findAccess,
      assignRole,
      removeRole,
    } as unknown as AuthorizationRepository);
  });

  it('returns the effective roles and permissions', async () => {
    await expect(service.getAccess('u1')).resolves.toEqual({
      roles: ['STUDENT'],
      permissions: ['ai.use', 'user.read.self'],
    });
  });

  it('checks single and multiple permissions', async () => {
    await expect(service.hasPermission('u1', 'ai.use')).resolves.toBe(true);
    await expect(service.hasPermission('u1', 'user.manage.roles')).resolves.toBe(false);
    await expect(service.hasAllPermissions('u1', ['ai.use', 'user.read.self'])).resolves.toBe(true);
    await expect(service.hasAllPermissions('u1', ['ai.use', 'system.config'])).resolves.toBe(false);
    await expect(service.hasAnyPermission('u1', ['system.config', 'ai.use'])).resolves.toBe(true);
    await expect(service.hasAnyPermission('u1', ['system.config'])).resolves.toBe(false);
  });

  it('denies an empty any-requirement and allows an empty all-requirement', async () => {
    await expect(service.hasAnyPermission('u1', [])).resolves.toBe(false);
    await expect(service.hasAllPermissions('u1', [])).resolves.toBe(true);
    expect(findAccess).not.toHaveBeenCalled();
  });

  it('delegates role assignment and removal', async () => {
    await expect(service.assignRole('u1', 'ADMIN')).resolves.toBe(true);
    await expect(service.removeRole('u1', 'ADMIN')).resolves.toBe(true);

    expect(assignRole).toHaveBeenCalledWith('u1', 'ADMIN');
    expect(removeRole).toHaveBeenCalledWith('u1', 'ADMIN');
  });
});
