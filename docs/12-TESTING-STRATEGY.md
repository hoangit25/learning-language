
# Testing Strategy

## 1. Goals

Tests must verify behavior, business rules, security and integration boundaries.

Passing tests do not automatically prove the whole system is correct, but untested critical behavior must never be reported as verified.

## 2. Test Levels

### Unit Tests
Test individual functions, services and business rules.

### Integration Tests
Test modules with database or external dependency boundaries.

### API Tests
Test request validation, responses and authorization.

### E2E Tests
Test complete user workflows.

### UI Tests
Test critical frontend interactions and states.

## 3. Required Test Areas

### Authentication
- Registration.
- Login.
- Logout.
- Token refresh.
- Revoked session.
- Expired session.
- Reuse detection.

### Authorization
- Unauthenticated access.
- Insufficient permission.
- Resource ownership.
- Admin-only operations.

### Learning
- Published content visibility.
- Enrollment.
- Lesson access.
- Exercise submission.
- Answer protection.
- Progress consistency.

### CMS
- Draft.
- Submission.
- Review.
- Rejection.
- Approval.
- Publication.
- Version history.

### AI
- Quota.
- Entitlement.
- Provider timeout.
- Invalid output.
- Provider failure.
- Usage records.

### Payment
- Signature validation.
- Amount verification.
- Duplicate callback.
- Failed transaction.
- Subscription activation.

## 4. Test Data

- Use isolated test data.
- Do not use production credentials.
- Do not depend on manually created production records.
- Clean up test data safely.
- Avoid tests that depend on execution order.

## 5. External Services

Use mocks or test environments for external AI and VNPay integrations.

Clearly distinguish:
- Mock test.
- Sandbox integration test.
- Production verification.

Never report a mock test as a real provider integration test.

## 6. Required Commands

The exact commands must match the actual package scripts.

Before running a command, inspect package.json or the relevant project configuration.

## 7. Definition of Test Completion

Report:
- Exact command.
- Environment.
- Pass/fail count.
- Skipped tests.
- Known limitations.
- External services not verified.

## 8. Auth E2E Suite (P2-12)

`apps/api/test` holds a real-database E2E suite that boots `AppModule` through supertest.

```bash
# Repository root. TEST_DATABASE_URL points at a disposable database.
# PowerShell: $env:TEST_DATABASE_URL='postgresql://postgres:postgres@localhost:5433/polyglot_academy_test?schema=public'
TEST_DATABASE_URL=postgresql://postgres:postgres@localhost:5432/polyglot_academy_test?schema=public pnpm test:e2e
```

Preparation (`apps/api/test/e2e-db.ts`) creates the database when missing, runs
`prisma migrate deploy`, seeds the role/permission matrix and is safe to repeat. `test/setup-env.ts`
forces the suite onto the test database with a test JWT secret, so the developer database is never
touched. The suite covers registration and duplicates, login failures/success, `/users/me`, refresh
rotation, reuse detection, logout/logout-all and password recovery, then deletes the accounts it
created.

Known limitation: without SMTP credentials no recovery email is delivered; the suite injects a known
reset token directly and exercises the token-consumption path.

