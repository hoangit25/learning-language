
# Authentication and Authorization

## 1. Principles

- NestJS is authoritative for authentication and authorization.
- Frontend route guards are not security boundaries.
- Deny access by default.
- Grant only required permissions.
- Verify resource ownership.
- Record sensitive administrative actions.

## 2. Roles

Approved role set (DEC-016):

- `STUDENT`
- `CONTENT_EDITOR`
- `CONTENT_REVIEWER`
- `ADMIN`
- `SUPER_ADMIN`

Assignment model:
- A user may hold several roles (`user_roles`, many-to-many).
- Roles are seeded reference data; the role catalogue is rows, not a PostgreSQL enum.
- Role-to-permission mappings are defined in P2-09; a role grants only the permissions it needs.
- The first `SUPER_ADMIN` account is created by an operator command with environment-supplied
  credentials; no credentials are stored in migrations or seeds.

### Role → permission matrix (DEC-022)

The seeded matrix is authoritative; `prisma/seed.ts` removes mappings that are no longer listed.

| Role | Permissions |
|---|---|
| STUDENT | `user.read.self`, `user.update.self`, `course.read.published`, `ai.use`, `payment.read`, `subscription.read` |
| CONTENT_EDITOR | STUDENT + `course.create`, `course.update`, `content.create`, `content.update`, `content.submit_review` |
| CONTENT_REVIEWER | `course.read.published`, `course.read.any`, `content.review`, `audit.read` |
| ADMIN | all 26 except `role.manage`, `system.config`, `user.manage.roles` |
| SUPER_ADMIN | all 26 permissions |

Effective permissions are resolved through `user_roles` → `role_permissions` → `permissions`, and only
for active, non-deleted accounts. The `AuthorizationService` is the single place that reads this model.

Guest access is anonymous and does not require a database role.

## 3. Permission Identifiers

Approved catalogue (DEC-017). The identifiers are exported by `CONSTANTS.PERMISSIONS` in
`packages/shared-config`, seeded into the `permissions` table and enforced by the backend.

User:
- `user.read.self`
- `user.update.self`
- `user.read.any`
- `user.update.any`
- `user.delete.any`
- `user.manage.roles`

Course:
- `course.read.published`
- `course.read.any`
- `course.create`
- `course.update`
- `course.delete`
- `course.publish`

Content:
- `content.create`
- `content.update`
- `content.submit_review`
- `content.review`
- `content.publish`

Payment and subscription:
- `payment.read`
- `payment.manage`
- `subscription.read`
- `subscription.manage`

AI:
- `ai.use`
- `ai.manage.quota`

Operations:
- `audit.read`
- `system.config`
- `role.manage`

Adding or renaming an identifier requires updating `packages/shared-config`, DEC-017 and this section.

## 4. Authorization Layers

### Authentication Guard
`AccessTokenGuard` verifies the bearer JWT (signature, expiry, issuer, audience) and exposes
`request.auth.userId` (P2-05).

### Permission Guard
`PermissionsGuard` reads `@RequirePermissions(...)` metadata and requires every listed permission via
`AuthorizationService`. A missing identity raises `AUTHENTICATION_REQUIRED`; an insufficient permission
raises `PERMISSION_DENIED`. Endpoints without metadata pass through.

### Role Guard
`RolesGuard` reads `@RequireRoles(...)` metadata; holding any listed role grants access. It uses the same
identity contract and error mapping as the permission guard.

Both guards are exported by `AuthorizationModule` and must be combined with `AccessTokenGuard` on
protected routes. They are implemented in P2-10 but not attached to endpoints yet; the admin surface in
Phase 3 consumes them.

### Ownership Policy
`OwnershipService.assertOwner(actorUserId, ownerUserId)` raises `PERMISSION_DENIED` when the ids differ.
Self-service endpoints (`GET` / `PATCH /users/me`) take the owner from the access token, so a caller can
never address another account. Domain resources (enrollments, attempts, courses) compose the same service
with their own lookup when those domains exist (P4).

### Entitlement Policy
Checks whether the user's plan or enrollment grants access.

All applicable checks must pass.

## 5. Session Requirements

Approved session design (DEC-018).

### Identifier and storage
- Session identifier: `refresh_tokens.id` (UUID); one row per issued token/device.
- Refresh token: opaque 256-bit random value. Only its SHA-256 hex digest is stored in
  `refresh_tokens.token_hash` (`char(64)`).
- Plaintext refresh tokens never reach the database, logs or audit records.

### Rotation and reuse detection
- Every refresh issues a new token in the same `family_id` and revokes the consumed token
  (`revoked_reason = 'ROTATED'`, `parent_token_id` records the chain).
- Presenting an already-revoked token means the token leaked: every still-active member of the family
  is revoked (`revoked_reason = 'REUSE_DETECTED'`), the replay returns `SESSION_EXPIRED`, and the
  replayed token keeps its original reason so the rotation history stays accurate. An expired token is
  refused but does not trigger family revocation.
- Two simultaneous refresh calls with the same token are indistinguishable from theft: the loser
  triggers reuse detection and the family is revoked. Clients must single-flight their refresh calls.
- Each rotation gives the successor a fresh `JWT_REFRESH_TOKEN_TTL` lifetime (sliding expiry).
- Only the newest 5 active families are kept; older families are revoked with `'SESSION_LIMIT'`.

### Expiration and delivery
- Access token: JWT valid for `JWT_ACCESS_TOKEN_TTL` (default 15 minutes).
- Refresh token: valid for `JWT_REFRESH_TOKEN_TTL` (default 7 days), delivered in an httpOnly,
  Secure, SameSite=Lax cookie.

### Revocation
- Logout revokes the presented token (`'LOGOUT'`).
- Logout-all revokes every active session of the user (`'LOGOUT_ALL'`).
- Password change revokes every family of the user (`'PASSWORD_CHANGED'`).
- Administrators may revoke with `user.manage.roles` / `system.config` (`'ADMIN_REVOKED'`).

### Device visibility
- `user_agent`, `ip_address`, `created_at` and `last_used_at` describe each active session.
- At most 5 active families per user; a sixth revokes the oldest.

### Password recovery
- `password_reset_tokens` stores only a SHA-256 hash, is single-use (`used_at`) and expires after
  `PASSWORD_RESET_TOKEN_TTL` (15 minutes, DEC-021).
- Requesting a new link invalidates older unused links; a successful reset invalidates every
  outstanding link of the user and revokes every active refresh session (`'PASSWORD_CHANGED'`).
- The forgot-password response is identical for unknown, inactive and existing accounts.

## 6. Sensitive Operations

Require explicit permission for:
- Role assignment.
- User suspension.
- Publishing content.
- Subscription changes.
- Payment adjustments.
- Security configuration.

Record actor, action, target and timestamp in audit records.

## 7. Authorization Tests

Test:
- Unauthenticated access.
- Authenticated but unauthorized access.
- Authorized access.
- Cross-user resource access.
- Revoked session.
- Expired session.
- Missing entitlement.
- Attempted privilege escalation.
