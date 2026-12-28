# Testing Strategy

## 1. Goals

Tests must verify behavior, business rules, security and integration boundaries.

Passing tests do not automatically prove the whole system is correct, but untested critical behavior must never be
reported as verified.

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

Preparation (`apps/api/test/e2e-db.ts`) creates the database when missing, runs `prisma migrate deploy`, seeds the
role/permission matrix and is safe to repeat. `test/setup-env.ts` forces the suite onto the test database with a test
JWT secret, so the developer database is never touched. The suite covers registration and duplicates, login
failures/success, `/users/me`, refresh rotation, reuse detection, logout/logout-all and password recovery, then deletes
the accounts it created.

Known limitation: without SMTP credentials no recovery email is delivered; the suite injects a known reset token
directly and exercises the token-consumption path.

## 9. CMS Integration Suite (P3-12)

`apps/api/test/cms.e2e-spec.ts` drives the complete authoring chain through the public HTTP surface (guards, DTO
validation, services and Prisma) rather than writing rows directly, so the guards and the content lifecycle are covered
together:

1. Authorization matrix: 401 without a token, 403 for a learner and for a reviewer trying to submit.
2. Validation paths: missing objectives, inconsistent pricing, duplicate slug, unknown course/module/ lesson, malformed
   lesson block and malformed multiple-choice options all return their documented status and field-level
   `error.details`.
3. Happy path with a detour: editor creates course -> module -> two lessons -> exercise, submits, content freezes (409
   on every write), reviewer rejects without a comment (400) and with one (course returns to DRAFT), the author edits
   and resubmits, the reviewer approves, an editor and a learner are refused at publication (403), an administrator
   publishes (201).
4. Persistence assertions: one `publication_history` row with the administrator as publisher, one `lesson_versions`
   snapshot per lesson with the original blocks, `is_published` and `version` fan-out on modules, lessons and exercises,
   both `content_reviews` decisions stored, and a second publication refused with 409.
5. Read surface: paginated publication history and lesson versions for permitted readers (200), 403 for a caller without
   `course.read.any`, 401 without a token, 404 for unknown ids.

Run it with the same command as the auth suite (`pnpm test:e2e`); the CMS suite adds three tests and needs a few extra
seconds because every scenario registers its own Argon2id accounts.

## 10. Public Catalogue Suite (P4-01)

`apps/api/test/course-catalogue.e2e-spec.ts` seeds one dedicated inactive-by-convention language (`xx-p401`) with two
PUBLISHED courses plus one DRAFT and one ARCHIVED course, then filters by that language id so the assertions stay
independent of other suites' data:

1. Only PUBLISHED rows are returned, newest `publishedAt` first, with `meta.pagination`.
2. The card projection omits `authorId`, the long `description` and `status`, and nests the language.
3. `isFree`, `q` (case-insensitive title search) and an unmatched `levelId` narrow the page as documented.
4. Malformed `categoryId`, non-boolean `isFree` and unknown query parameters return `400 VALIDATION_ERROR`.

The suite deletes its courses and the language in `afterAll`, so the test database returns to the seeded state.

## 11. Course Detail Suite (P4-02)

`apps/api/test/course-detail.e2e-spec.ts` seeds a language (`xx-p402`) with one PUBLISHED course that has a published
module, a draft module, two published lessons (out of order), an unpublished lesson and a published exercise, plus a
DRAFT and an ARCHIVED course:

1. The detail payload carries description, objectives, prerequisites and `version`, and the `curriculum` totals count
   only published content (`moduleCount`, `lessonCount`, `totalEstimatedMinutes`).
2. Module and lesson outlines keep `displayOrder` order, and unpublished modules/lessons stay hidden.
3. The projection omits `authorId`, `status`, audit timestamps, `contentBlocks` and `correctAnswer`, and no `exercises`
   collection is exposed.
4. DRAFT, ARCHIVED and unknown ids all return the same `404 RESOURCE_NOT_FOUND`, and a malformed id returns
   `400 VALIDATION_ERROR`.

Delete order in `afterAll`: exercises -> lessons -> modules -> courses -> language.

## 12. Enrollment Suite (P4-03)

`apps/api/test/enrollments.e2e-spec.ts` creates a language (`xx-p403`) with two PUBLISHED courses (one free, one paid),
one DRAFT and one ARCHIVED course, then registers two learners through the real auth endpoints and drives enrollment
over HTTP:

1. Both endpoints answer `401 AUTHENTICATION_REQUIRED` without a bearer token.
2. Enrolling in the free course returns `access: "full"` with `created: true`; repeating the call is idempotent
   (`created: false`, same id) and leaves exactly one stored row.
3. Enrolling in the paid course succeeds with `access: "payment_required"` (DEC-029).
4. `GET /api/v1/me/enrollments` lists only the caller rows newest first with pagination metadata, and the second learner
   sees an empty page.
5. DRAFT and unknown ids return `404 RESOURCE_NOT_FOUND`; ARCHIVED returns `409 RESOURCE_CONFLICT`; nothing extra is
   stored.
6. A malformed course id and unknown query parameters return `400 VALIDATION_ERROR`.

The suite deletes enrollments, courses, the language and both accounts in `afterAll`.

## 13. Lesson Player Suite (P4-04)

`apps/api/test/lesson-player.e2e-spec.ts` creates a language (`xx-p404`) with a free PUBLISHED course (a published module,
an unpublished module, a published lesson whose `version` is 2 with snapshots for versions 1 and 2, an unpublished lesson
and a lesson inside the unpublished module) and a paid PUBLISHED course, then registers two learners over HTTP:

1. Without a bearer token the endpoint answers `401 AUTHENTICATION_REQUIRED`.
2. An authenticated learner who is not enrolled gets `403 PERMISSION_DENIED`, and so does a second learner who is
   enrolled in nothing: one learner can never read another learner's course.
3. After enrolling in the free course the payload reports `access: "full"`, `content.source: "snapshot"`,
   `content.version: 2` and the blocks of snapshot 2 — the string from the live `content_blocks` column never appears, so
   the served body is proven to come from the immutable snapshot (DEC-028).
4. The same read stamps `last_accessed_at` on the enrollment row.
5. Enrolling in the paid course still returns `403 PERMISSION_DENIED`; the paywall is enforced server-side until Phase 6.
6. An unpublished lesson, a lesson inside an unpublished module and an unknown id all return the same
   `404 RESOURCE_NOT_FOUND`, and a malformed id returns `400 VALIDATION_ERROR`.

Cleanup order in `afterAll`: enrollments -> exercises -> lesson versions -> lessons -> modules -> courses -> language ->
accounts.

## 14. Lesson Vocabulary Suite (P4-05)

`apps/api/test/lesson-vocabulary.e2e-spec.ts` covers the lesson study list of the student learning phase:

- Authoring: a `CONTENT_EDITOR` attaches entries to a DRAFT lesson (implicit append order and an
  explicit order), receives `409` for a duplicate link, `400` for an inactive entry or one from another
  language, `404` for unknown lessons or entries and `409` once the course is no longer DRAFT; a
  `STUDENT` receives `403`.
- Delivery: `GET /api/v1/lessons/:id/vocabulary` answers `401` without a token, `403` before enrollment
  and `404` for an unpublished lesson; after enrollment it returns the entries in lesson order with the
  translations, hides an inactive entry, reports `count` and `access`, and stamps `last_accessed_at`.
- Detaching removes the entry from the list on the next read.

The suite builds its own language (`xx-p405`), vocabulary rows, course, module, lesson, reviewer and
admin accounts, then deletes them in `afterAll` in dependency order.

## 15. Lesson Grammar Suite (P4-06)

`apps/api/test/lesson-grammar.e2e-spec.ts` mirrors the vocabulary suite for grammar points:

- Authoring: a `CONTENT_EDITOR` attaches points to a DRAFT lesson (implicit append order and an explicit
  order), receives `409` for a duplicate link, `400` for an inactive point or one from another language,
  `404` for unknown lessons or points and `409` once the course is no longer DRAFT; a `STUDENT`
  receives `403` and an anonymous call `401`.
- Delivery: `GET /api/v1/lessons/:id/grammar` answers `404` before publication, `403` before enrollment
  and `403` for a second learner, then returns the entries in lesson order with explanation, structure,
  examples and exceptions, reports `count`/`access` and stamps `last_accessed_at`.
- An inactive point linked directly in the database is filtered out, and an unpublished lesson returns
  the same `404` (a malformed id returns `400`).

The suite builds its own language (`xx-p406`), grammar points, course, module, lesson, reviewer and admin
accounts, then deletes them in `afterAll` in dependency order.

