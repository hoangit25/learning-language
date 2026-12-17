import {
  PERMISSIONS_KEY,
  RequirePermissions,
  RequireRoles,
  ROLES_KEY,
} from './require-permissions.decorator';

class Endpoint {
  @RequirePermissions('user.read.any', 'user.manage.roles')
  handler(): void {
    // decorated for metadata inspection only
  }
}

@RequireRoles('ADMIN', 'SUPER_ADMIN')
class AdminController {}

describe('authorization decorators', () => {
  it('stores the required permissions on the handler', () => {
    const descriptor = Object.getOwnPropertyDescriptor(Endpoint.prototype, 'handler');
    const metadata = Reflect.getMetadata(PERMISSIONS_KEY, descriptor?.value as object);

    expect(metadata).toEqual(['user.read.any', 'user.manage.roles']);
  });

  it('stores the required roles on the class', () => {
    expect(Reflect.getMetadata(ROLES_KEY, AdminController)).toEqual(['ADMIN', 'SUPER_ADMIN']);
  });
});
