import { Module } from '@nestjs/common';

import { AccessTokenGuard } from '../auth/access-token.guard';

import { AuthorizationRepository } from './authorization.repository';
import { AuthorizationService } from './authorization.service';
import { OwnershipService } from './ownership.service';
import { PermissionsGuard } from './permissions.guard';
import { RolesGuard } from './roles.guard';

@Module({
  providers: [
    AuthorizationRepository,
    AuthorizationService,
    OwnershipService,
    AccessTokenGuard,
    PermissionsGuard,
    RolesGuard,
  ],
  exports: [AuthorizationService, OwnershipService, AccessTokenGuard, PermissionsGuard, RolesGuard],
})
export class AuthorizationModule {}
