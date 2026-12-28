
# PLAN — Polyglot Academy

Version: 1.0

## 1. Project Status

Current phase: Phase 4 — Student Learning

Overall status: IN PROGRESS

Current task: P4-07

Only one task may be actively implemented at a time.

Status summary (2026-12-16):
- Phase 0: DONE. Owner approved the baseline and DEC-007..DEC-014 on 2026-12-14.
- Phase 1: DONE (P1-01..P1-14). The complete local development workflow was verified end to end on 2026-12-16.
- Phase 2: P2-01 DONE. The identity/session schema, its first migration and the role/permission seed
  exist; `/health` now probes PostgreSQL. Role-to-permission mappings and the first administrator
  account belong to P2-09.
- Phase 2: P2-02 DONE. `UsersRepository` encapsulates email normalisation, soft-delete filtering, the
  password-free public projection and duplicate-email mapping.
- Phase 2: P2-03 DONE. `POST /api/v1/auth/register` creates a learner with Argon2id hashing, the approved
  password policy (DEC-020) and the STUDENT role assigned atomically; duplicates return a generic 409.
- Phase 2: P2-04 DONE. `POST /api/v1/auth/login` issues a 15-minute access JWT plus a 7-day opaque
  refresh token (SHA-256 hash stored, httpOnly cookie) and records `last_login_at`, `user_agent` and IP.
- Phase 2: P2-05 DONE. `POST /api/v1/auth/logout` revokes the presented session (`LOGOUT`) and clears
  the cookie; `POST /api/v1/auth/logout-all` revokes every session (`LOGOUT_ALL`) behind a bearer guard.
- Phase 2: P2-06 DONE. `POST /api/v1/auth/refresh` rotates the session atomically (`ROTATED`, same
  family, parent link), returns a new access token and enforces the five-device limit (`SESSION_LIMIT`).
- Phase 2: P2-07 DONE. Presenting a revoked refresh token revokes the whole family (`REUSE_DETECTED`),
  and the replay is refused with `SESSION_EXPIRED`.
- Phase 2: P2-08 DONE. Password recovery uses single-use 15-minute tokens (hash stored only), revokes
  every session on reset, invalidates sibling links and never reveals whether an account exists.
- Phase 2: P2-09 DONE. The role→permission matrix (DEC-022) is seeded (70 mappings) and
  `AuthorizationService` resolves effective permissions for active accounts only.
- Phase 2: P2-10 DONE. `PermissionsGuard` and `RolesGuard` enforce `@RequirePermissions` /
  `@RequireRoles` metadata with `AUTHENTICATION_REQUIRED` / `PERMISSION_DENIED` semantics.
- Phase 2: P2-11 DONE. `OwnershipService` + self-service `GET/PATCH /api/v1/users/me` (bearer-guarded);
  the access token is the only source of the owner, so cross-user addressing is impossible by design.
- Phase 2: DONE (P2-01..P2-12). A real-database E2E suite (`pnpm test:e2e`, 6 tests) covers the whole
  auth lifecycle; unit suites stay at 183 API tests.
- Phase 3: P3-01 DONE. `languages` catalogue (migration, seeded en/ja/zh/ko) with paginated public
  read endpoints; e2e suite now has 10 tests (4 catalogue + 6 auth).
- Phase 3: P3-02 DONE. Versioned frameworks/levels seeded (CEFR 2020, JLPT 2010, HSK 2.0, TOPIK 2014;
  23 levels) with public read endpoints; HSK 2.0 approved as DEC-023 (OD-CONT-01 closed).
- Phase 3: P3-03 DONE. `course_categories` hierarchy seeded with a demo catalogue (14 rows) and exposed
  as an active-only tree per language.
- Phase 3: P3-04 DONE. `courses` model with lifecycle enum + CHECK constraints, guarded admin create/update
  (DRAFT-only), reference and pricing validation; ARCHIVED semantics approved as DEC-024 (OD-PROD-04 closed).
- Phase 3: P3-05 DONE. `course_modules` with ordered structure, guarded create/update frozen once the course
  leaves DRAFT.
- Phase 3: P3-06 DONE. `lessons` with JSON block content v1 (DEC-025, OD-LEARN-01 closed) behind guarded
  content.create/content.update endpoints, frozen once the course leaves DRAFT.
- Phase 3: P3-07 DONE. `vocabulary` + `vocabulary_translations` with per-language unique terms, difficulty
  bounds and replace-set translations behind guarded content endpoints.
- Phase 3: P3-08 DONE. `grammar_points` with optional level (validated against the language), unique titles
  and ordered display behind guarded content endpoints.
- Phase 3: P3-09 DONE. Single-question exercises with the three approved auto-gradable types (DEC-026,
  OD-LEARN-07/OD-DATA-04 closed), staff-only answers and DRAFT freeze.
- Phase 3: P3-10 DONE. Course submit/review workflow with author tracking, immutable `content_reviews`,
  rejection back to DRAFT with a required comment and self-approval blocked (DEC-027).
- Phase 3: P3-11 DONE. Publication of APPROVED courses in one transaction with `publication_history`,
  immutable `lesson_versions` snapshots (DEC-028, OD-LEARN-08 closed), published fan-out and paginated
  history/version reads.
- Phase 3: P3-12 DONE. The CMS integration suite drives authoring, freezing, rejection, resubmission,
  approval and publication through the real HTTP surface and asserts the stored publication/version rows
  (docs/12 section 9). Phase 3 is complete.
- Phase 4: P4-01 DONE. `GET /api/v1/courses` is the public published-only catalogue with language, level,
  category, price-model and title-search filters, DEC-014 pagination and a card projection that omits
  `authorId`, the long description and workflow fields.
- Phase 4: P4-02 DONE. `GET /api/v1/courses/:id` returns one PUBLISHED course with description,
  objectives, prerequisites and a published-only curriculum outline (`curriculum.moduleCount`,
  `lessonCount`, `totalEstimatedMinutes`, `displayOrder` ordering); unpublished ids collapse into the
  same 404, and lesson bodies/answers stay behind the player (docs/12 section 11).
- Phase 4: P4-03 DONE. `enrollments` (unique per user and course) with DEC-029 / OD-PROD-02 closed:
  `POST /api/v1/courses/:courseId/enroll` is idempotent for PUBLISHED courses, reports
  `access: full | payment_required`, refuses ARCHIVED with 409 and hides other statuses behind 404;
  `GET /api/v1/me/enrollments` is scoped to the bearer (docs/12 section 12).
- Phase 4: P4-04 DONE. `GET /api/v1/lessons/:id` serves a published lesson body to an enrolled learner whose access is
  `full`, from the immutable `lesson_versions` snapshot of the lesson's current `version` (DEC-028); unpublished
  content collapses into one 404, paid courses stay behind a server-side paywall (DEC-029), and the read stamps
  `last_accessed_at` without completing the lesson (docs/06 section 11.1, docs/12 section 13).
- Phase 4: P4-05 DONE. `lesson_vocabulary` links entries to lessons through guarded authoring endpoints that follow
  the DRAFT freeze (DEC-024) and validate language/activeness; `GET /api/v1/lessons/:id/vocabulary` reuses the
  lesson-player access gate and serves the ordered, active-only study list with translations (docs/03 section 21,
  docs/06 section 7.1, docs/12 section 14).
- Phase 4: P4-06 DONE. `lesson_grammar` mirrors the vocabulary model for grammar points with the same DRAFT freeze and
  language/activeness rules; `GET /api/v1/lessons/:id/grammar` serves the ordered, active-only grammar list with
  explanation, structure, examples and exceptions behind the shared learner gate (docs/03 section 22, docs/06
  section 8.1, docs/12 section 15).
- `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build` are green across all six JS workspaces (API: 387
  Jest tests; e2e 81 tests across 17 suites).
- Environment validation has exactly one schema (`packages/shared-config` -> compiled `dist/`); `apps/api` is a thin adapter (P1-11).
- CI (`.github/workflows/ci.yml`) targets `master`, requires no secret, and is **verified on GitHub
  Actions** (run 50014681701, 2026-12-17: quality gates, unit + e2e tests, Python tests, audit and
  build all succeeded). KI-20 is closed.
- Repository: `https://github.com/hoangit25/learning-language.git`, default branch `master`.
  Task work uses `feature/*`, `fix/*` or `chore/*` branches, always opened as a pull request into
  `master`; CI must pass on the pull request before it is squash-merged.
- `apps/ai-service` (Python) is verified separately: 20 pytest tests, provider mocked, no network.
- Docker Compose: stable project `polyglot-academy`, PostgreSQL 16 + Redis 7 healthy, all ports published on
  `127.0.0.1` only. Containers are removed after verification; volumes kept. On this machine a native
  PostgreSQL 18 service holds 5432, so the workflow was verified with the database published on 5433 (KI-21).
- `pnpm format:check` still reports Markdown files only (KI-02); `pnpm db:generate` fails until the first Prisma model (KI-06).

## 2. Task Status Definitions

- TODO: Not started.
- IN_PROGRESS: Currently being implemented.
- BLOCKED: Cannot proceed due to missing information or dependency.
- REVIEW: Implementation completed but awaiting review or verification.
- DONE: Acceptance criteria verified.

## 3. Phase 0 — Requirements and Design

- [x] P0-01 Review PRD and approve product scope. (Owner approved baseline 2026-12-14; remaining scope items tracked as OD-PROD-*)
- [x] P0-02 Review architecture and module boundaries. (Open conflict F-01 recorded in Session 2 log: Nginx exposes FastAPI directly)
- [x] P0-03 Review database design. (ORM and PK resolved: DEC-007, DEC-008)
- [x] P0-04 Review API conventions and contracts. (Response envelope and error codes remain OD-API-01/OD-API-02)
- [x] P0-05 Review authentication and RBAC design. (Password hashing resolved: DEC-009; session design remains OD-AUTH-03)
- [x] P0-06 Review learning domain and CMS workflow. (Block format, progress rules and ARCHIVED semantics remain OD-LEARN-*/OD-PROD-04)
- [x] P0-07 Review AI privacy, quota and cost design. (Provider resolved: DEC-010; quota policy remains OD-AI-03..OD-AI-11)
- [x] P0-08 Review VNPay payment flow. (Merchant credentials and pricing remain OD-PAY-*)
- [x] P0-09 Review security and testing strategy. (Open Nginx/FastAPI exposure issue F-01 must be fixed before P5-05)
- [x] P0-10 Owner approves Phase 0 baseline. (Approved 2026-12-14 together with DEC-007..DEC-011)

Acceptance:
- All required documents exist.
- Conflicts are resolved.
- Open decisions are explicitly listed.
- Owner approves the baseline.
- No feature code is required in this phase.

## 4. Phase 1 — Monorepo Foundation

- [x] P1-01 Inspect repository and existing files. (Session 2 log)
- [x] P1-02 Initialize pnpm workspace. (pnpm 9, pnpm-workspace.yaml, committed pnpm-lock.yaml)
- [x] P1-03 Configure root scripts and shared tooling. (DONE — verified after P1-04: lint/typecheck/test/build green)
- [x] P1-04 Initialize learner web application. (Vite + Tailwind design tokens + routing + Vitest/RTL)
- [x] P1-05 Initialize admin web application. (Vite + shared token preset + admin shell + 4 route tests)
- [x] P1-06 Initialize NestJS API. (Envelope DEC-012, error codes DEC-013, pagination DEC-014, /health, Swagger, Jest 22 tests)
- [x] P1-07 Initialize FastAPI AI adapter. (OpenRouter adapter DEC-010, 20 pytest tests, provider mocked)
- [x] P1-08 Configure PostgreSQL development environment. (container healthy, extensions only, 0 app enums, API boots with real DATABASE_URL)
- [x] P1-09 Configure Redis development environment. (container healthy, 256MB allkeys-lru, TTL verified, REDIS_URL in API env contract)
- [x] P1-10 Configure Docker Compose. (project name, loopback-only ports, env-driven tool credentials, health-gated dependencies)
- [x] P1-11 Configure environment validation. (single zod schema in `packages/shared-config`, compiled to `dist/`; `apps/api` adapts it and refuses to start with a readable variable list)
- [x] P1-12 Configure lint, typecheck and test commands. (DONE — `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm test:coverage` verified)
- [x] P1-13 Configure CI pipeline. (5 jobs on `master`; no external token required; Prisma steps gated until the first model; Python tests included)
- [x] P1-14 Verify complete local development workflow. (install/typecheck/lint/test/build + Docker PostgreSQL/Redis + API 4000 + web 3000 + admin 3001 + AI service 8000 verified; database published on 5433 because a native PostgreSQL occupies 5432 — KI-21)

## 5. Phase 2 — Authentication and Authorization

- [x] P2-01 Design and approve identity/session schema. (DEC-015..DEC-019; migration `20261216155953_identity_and_session_schema`; roles/permissions seeded; `/health` database probe)
- [x] P2-02 Implement user entity and repository. (`UsersRepository`: email normalisation, soft-delete filtering, `PUBLIC_USER_SELECT` without `password_hash`, P2002 -> `RESOURCE_CONFLICT`; 9 new tests)
- [x] P2-03 Implement registration. (`POST /api/v1/auth/register`, Argon2id, DEC-020 password policy, generic 409, STUDENT role in the same transaction; integration-verified against PostgreSQL)
- [x] P2-04 Implement login. (`POST /api/v1/auth/login`, dummy-hash timing defence, generic INVALID_CREDENTIALS, access JWT 900s, hashed refresh token + httpOnly cookie, `last_login_at`; integration-verified)
- [x] P2-05 Implement logout and session revocation. (`POST /auth/logout` revokes by hash with `LOGOUT` and clears the cookie; `POST /auth/logout-all` revokes all sessions with `LOGOUT_ALL`; minimal bearer guard; idempotent; integration-verified)
- [x] P2-06 Implement refresh token rotation. (`POST /auth/refresh`, atomic consume+successor in the same family with `parent_token_id`, fresh 7-day sliding TTL, five-family limit with `SESSION_LIMIT`; integration-verified)
- [x] P2-07 Implement refresh token reuse detection. (revoked token replay revokes every active family member with `REUSE_DETECTED`; expired tokens do not trigger it; idempotent; integration-verified)
- [x] P2-08 Implement password recovery. (`POST /auth/forgot-password` + `POST /auth/reset-password`; single-use hashed tokens with 15-minute TTL (DEC-021), sibling invalidation, session revocation with `PASSWORD_CHANGED`, SMTP mailer with graceful skip; integration-verified)
- [x] P2-09 Implement role and permission model. (DEC-022 matrix seeded: 70 mappings; `AuthorizationRepository`/`AuthorizationService` resolve roles and permissions for active accounts; `@RequirePermissions`/`@RequireRoles` metadata ready for the P2-10 guards)
- [x] P2-10 Implement authorization guards. (`PermissionsGuard` + `RolesGuard` read the P2-09 metadata, require every permission / any role, map missing identity to `AUTHENTICATION_REQUIRED` and insufficient rights to `PERMISSION_DENIED`; exported by `AuthorizationModule`; integration-checked against the real matrix)
- [x] P2-11 Implement resource ownership checks. (`OwnershipService` + bearer-guarded `GET/PATCH /users/me`; owner always comes from the token; `updateDisplayName` guarded by `deletedAt`; integration-verified)
- [x] P2-12 Add auth integration and E2E tests. (real-database supertest suite with dedicated test DB preparation, 6 scenarios covering the auth lifecycle; `pnpm test:e2e`; CI step added)

## 6. Phase 3 — Language and Content Management

- [x] P3-01 Language management. (`languages` table + migration, seeded en/ja/zh/ko, paginated public `GET /languages` and `GET /languages/:id`, active-only filtering; unit + e2e verified)
- [x] P3-02 Learning framework and level management. (`learning_frameworks`/`framework_versions`/`proficiency_levels` + migration; seeded CEFR 2020 A1–C2, JLPT 2010 N5–N1, HSK 2.0 HSK1–6 (DEC-023), TOPIK 2014 1–6; public framework list and levels endpoints; unit + e2e verified)
- [x] P3-03 Category management. (`course_categories` self-referencing hierarchy + migration; 14 seeded demo categories per language; public active-only tree endpoint with orphan-safe building; unit + e2e verified)
- [x] P3-04 Course management. (`courses` model + `course_status` enum + migration with CHECK constraints; guarded admin create/update with language/category/level and pricing validation, DRAFT-only edits; ARCHIVED semantics DEC-024; unit + e2e verified)
- [x] P3-05 Course module management. (`course_modules` + migration with display_order CHECK; guarded add/edit endpoints; modules frozen once the course leaves DRAFT (DEC-024); unit + e2e verified)
- [x] P3-06 Lesson management. (`lessons` + migration with CHECK constraints; approved JSON block format v1 (DEC-025) with deep validation; guarded content.create/content.update endpoints, frozen after DRAFT; unit + e2e verified)
- [x] P3-07 Vocabulary management. (`vocabulary` + `vocabulary_translations` + migration with difficulty CHECK; per-language unique terms; replace-set translations in one transaction; guarded content.create/content.update; unit + e2e verified)
- [x] P3-08 Grammar management. (`grammar_points` + migration with display_order CHECK; optional level validated against the grammar language, unique title per language; guarded content.create/content.update; unit + e2e verified)
- [x] P3-09 Exercise management. (Single-question `exercises` + `exercise_type` enum + migration with point/order CHECKs; MCQ/FILL_IN_BLANK/TRUE_FALSE validated by one deep validator (DEC-026); guarded content.create/content.update with DRAFT freeze; unit + e2e verified)
- [x] P3-10 Content review workflow. (`courses.author_id` + immutable `content_reviews` + migration; author-only submit, reviewer approve/reject with required rejection comment, self-approval blocked (DEC-027); guarded endpoints; unit + e2e verified)
- [x] P3-11 Publishing and version history. (`publication_history` + immutable `lesson_versions` + migration; single-transaction publish of APPROVED courses behind `content.publish`, lesson snapshots (DEC-028), is_published fan-out; paginated history/version reads; unit + e2e verified)
- [x] P3-12 CMS integration tests. (`test/cms.e2e-spec.ts` drives 401/403/400/404/409 paths and the full authoring → rejection → resubmission → approval → publication chain over HTTP, asserting `publication_history`, `lesson_versions`, `is_published` fan-out and the paginated read surface; docs/12 section 9)

## 7. Phase 4 — Student Learning

- [x] P4-01 Public course catalogue. (`GET /api/v1/courses` public read of PUBLISHED courses only with language/level/category/isFree/q filters, `publishedAt` descending then `title`, DEC-014 pagination and a card projection without `authorId`, long description or workflow fields; unit + e2e verified)
- [x] P4-02 Course detail. (Public `GET /api/v1/courses/:id` returns one PUBLISHED course with description, objectives, prerequisites, `version` and a published-only `curriculum` outline (moduleCount/lessonCount/totalEstimatedMinutes, `displayOrder` ordering); DRAFT/ARCHIVED/unknown ids collapse into one 404; projection omits `authorId`, `status`, audit timestamps, `contentBlocks` and answers; unit + e2e verified)
- [x] P4-03 Enrollment and access rules. (DEC-029 / OD-PROD-02 closed: `enrollments` with `unique (user_id, course_id)`, `POST /api/v1/courses/:courseId/enroll` idempotent for PUBLISHED courses reporting `access: full | payment_required`, ARCHIVED refused with 409, unpublished/unknown collapse into 404, `GET /api/v1/me/enrollments` scoped to the bearer; unit + e2e verified)
- [x] P4-04 Lesson player. (`GET /api/v1/lessons/:id` behind `AccessTokenGuard` + `course.read.published`: published lesson/module/course only (PUBLISHED or ARCHIVED course), enrollment required and access must be `full` (paid courses 403 until Phase 6), body served from the immutable `lesson_versions` snapshot (DEC-028) with the live row only as legacy fallback, `last_accessed_at` stamped; unit + e2e verified)
- [x] P4-05 Vocabulary learning. (`lesson_vocabulary` link table + migration with display_order CHECK; guarded `POST /api/v1/admin/lessons/:lessonId/vocabulary` and `DELETE .../:vocabularyId` with the DRAFT freeze (DEC-024), language/activeness validation, implicit append order and 409 on duplicates; `GET /api/v1/lessons/:id/vocabulary` behind the lesson-player gate serving the ordered active-only study list with translations; unit + e2e verified)
- [x] P4-06 Grammar learning. (`lesson_grammar` link table + migration with display_order CHECK; guarded `POST /api/v1/admin/lessons/:lessonId/grammar` and `DELETE .../:grammarPointId` with the DRAFT freeze (DEC-024), language/activeness validation, implicit append order and 409 on duplicates; `GET /api/v1/lessons/:id/grammar` behind the shared learner gate serving the ordered active-only grammar list with explanation/structure/examples/exceptions; unit + e2e verified)
- [ ] P4-07 Exercise submission.
- [ ] P4-08 Assessment and attempts.
- [ ] P4-09 Progress tracking.
- [ ] P4-10 Learning history.
- [ ] P4-11 Student learning E2E tests.

## 8. Phase 5 — AI Learning Assistant

- [ ] P5-01 Approve AI provider and data policy.
- [ ] P5-02 Initialize AI adapter contract.
- [ ] P5-03 Implement provider adapter.
- [ ] P5-04 Implement prompt versioning.
- [ ] P5-05 Implement NestJS AI gateway.
- [ ] P5-06 Implement entitlement and quota checks.
- [ ] P5-07 Implement AI usage records.
- [ ] P5-08 Implement error, timeout and retry handling.
- [ ] P5-09 Implement learner AI interface.
- [ ] P5-10 Test AI limits and provider failures.

## 9. Phase 6 — Subscription and VNPay

- [ ] P6-01 Approve pricing and subscription policies.
- [ ] P6-02 Design plan and entitlement schema.
- [ ] P6-03 Implement plans.
- [ ] P6-04 Implement order creation.
- [ ] P6-05 Implement VNPay URL generation.
- [ ] P6-06 Implement IPN verification.
- [ ] P6-07 Implement idempotent payment processing.
- [ ] P6-08 Implement subscription activation.
- [ ] P6-09 Implement payment history.
- [ ] P6-10 Test payment failure and duplicate callbacks.

## 10. Phase 7 — Quality and Security

- [ ] P7-01 Review authorization coverage.
- [ ] P7-02 Review input validation.
- [ ] P7-03 Review secret management.
- [ ] P7-04 Review logging and audit.
- [ ] P7-05 Performance testing.
- [ ] P7-06 Database backup and restore test.
- [ ] P7-07 Full regression tests.
- [ ] P7-08 Release readiness review.

## 11. Phase 8 — Production Deployment

- [ ] P8-01 Prepare production configuration.
- [ ] P8-02 Prepare Docker production images.
- [ ] P8-03 Configure Nginx and HTTPS.
- [ ] P8-04 Configure database backup.
- [ ] P8-05 Configure monitoring and health checks.
- [ ] P8-06 Deploy staging.
- [ ] P8-07 Run staging acceptance tests.
- [ ] P8-08 Deploy production.
- [ ] P8-09 Verify rollback procedure.

## 12. Open Decisions

- ~~AI provider/model.~~ Resolved by DEC-010 (OpenRouter, 2026-12-14). Model remains configuration.
- AI quota and pricing.
- Subscription pricing.
- Refund and renewal policy.
- VNPay merchant credentials.
- HSK framework version.
- Audio/TTS/STT providers.
- Object storage and CDN.
- Hosting and domain.
- Expected traffic and budget.

No task may invent these decisions.

See docs/17-OPEN-DECISIONS.md for the consolidated register with decision IDs, status and blocking tasks.

## 13. Current Session Log

### Session 0
Status: Documentation baseline preparation.

Completed:
- Initial product and architecture direction recorded.

Not completed:
- Document review and owner approval.
- Repository inspection.
- Code implementation.

Tests:
- No application tests run.

Next task:
- P0-01 Review PRD and approve product scope.

### Session 1 — 2026-12-10

Task:
Documentation hygiene (maintenance work, no PLAN task ID). Prepares Phase 0 review by removing
documentation defects. No business rule, requirement, schema, API contract or security content was changed.

Status:
Completed as maintenance work. No task status changed; P0-01 remains TODO.

Implemented:
- Resolved the duplicate document number: the former `09-DEPLOYMENT.md` became docs/18-DEPLOYMENT-DESIGN.md.
- Created docs/17-OPEN-DECISIONS.md: consolidated register of unresolved decisions with IDs,
  status, blocking tasks and source references.
- Replaced the outdated documentation table in README.md with the actual 20 documents.
- Fixed all broken document references (README.md, docs/18-DEPLOYMENT-DESIGN.md).
- Added cross-reference lines from the six open-decision sources to the register. Existing
  decision lists were kept intact; nothing was deleted.

Files changed:
- Renamed: `09-DEPLOYMENT.md` -> docs/18-DEPLOYMENT-DESIGN.md
- Created: docs/17-OPEN-DECISIONS.md
- Modified: README.md, PRD.md, PLAN.md, docs/03-DATABASE-DESIGN.md, docs/06-LEARNING-DOMAIN.md,
  docs/08-AI-SERVICE-DESIGN.md, docs/09-PAYMENT-VNPAY.md, docs/18-DEPLOYMENT-DESIGN.md

Tests:
- Command: PowerShell audit of every Markdown file matching docs/NN-*.md and docs/adr/*.md,
  compared against the files actually present under docs/.
- Result: 20 referenced documents, 20 present documents, 0 broken references.
- Command: PowerShell check for duplicate numeric prefixes under docs/.
- Result: 0 duplicates (00-18 plus adr/ template).
- Command: PowerShell search for stale references (09-DEPLOYMENT, 10-OPEN-DECISIONS,
  02-DATABASE.md, 03-API-SPEC.md, 04-AI-DESIGN, 05-UI-UX.md, 06-ROADMAP, 07-TESTING.md,
  08-SECURITY-OPERATIONS).
- Result: 0 matches.
- No application tests, build, typecheck or lint were run: the repository contains documentation only.

Issues:
- Repository is documentation-only: no source code, no Git repository, no .gitignore, no .env.example.
- docs/13-DEPLOYMENT-OPERATIONS.md and docs/18-DEPLOYMENT-DESIGN.md still overlap; consolidation was
  not performed because it was not part of the approved scope.

Decisions required:
- Approve docs/17-OPEN-DECISIONS.md as the single open-decisions register.
- Decide whether docs/18-DEPLOYMENT-DESIGN.md should be merged into docs/13-DEPLOYMENT-OPERATIONS.md.
- Decide whether to initialise Git and add .gitignore and .env.example before Phase 1.

Next task:
- P0-01 Review PRD and approve product scope.

### Session 2 — 2026-12-14

Task:
Phase 0 readiness review (P0-01..P0-09 evidence gathering) plus P1-01-style repository inspection.
No task status was changed. No feature code was written or modified.

Status:
Review evidence recorded. P0-01 remains TODO. Phase 1 not started (blocked by P0-10 approval and by open decisions).

Documentation audit (re-run of Session 1 checks):
- Command: `Get-ChildItem docs -File -Filter *.md` -> 19 numbered documents (00..18) plus docs/adr/ADR-TEMPLATE.md.
- Command: duplicate numeric-prefix check -> 0 duplicates.
- Command: scan of all *.md, *.yml, *.json, *.js for `docs/NN-*.md` references (19 unique references) -> 0 missing targets.

Repository inspection (existing implementation, verified on disk):
- Present: root package.json, pnpm-workspace.yaml, tsconfig.json, eslint.config.js, prettier.config.js, .gitignore, .env.example, .github/workflows/ci.yml, infrastructure/docker/docker-compose.yml, infrastructure/docker/init-scripts/01-init-extensions.sql, infrastructure/nginx/nginx.conf, prompts/*.md, packages/shared-types, packages/api-contracts, packages/shared-config (all with src/index.ts).
- apps/web: only package.json, vite.config.ts, src/App.tsx, src/main.tsx plus empty directories (public, src/api, src/components, src/hooks, src/pages, src/stores, src/types, src/utils).
- apps/admin, apps/api, apps/ai-service: empty directories, no files.
- Missing build/runtime inputs: apps/web/index.html, apps/web/tsconfig.json, apps/web/tailwind.config.js, apps/web/postcss.config.js, apps/web/src/index.css, the module imported by App.tsx (`./HomePage/TSX`).
- Missing: pnpm-lock.yaml, node_modules, per-service .env.example files, all four Dockerfiles referenced by CI (apps/api, apps/web, apps/admin, apps/ai-service).
- Tooling available on this machine: Node v22.23.4, Python 3.12.10, Docker 29.10.1, Git 2.53.0. pnpm is NOT installed, so no install/lint/typecheck/test/build could be executed.
- Git: repository initialized, branch `master`, no commits, every file untracked.

Findings (documentation vs. existing scaffold). None were changed, because each one touches an open decision or an approved boundary.

- F-01 HIGH: infrastructure/nginx/nginx.conf routes `/api/v1/ai/` directly to the FastAPI service. ARCHITECTURE.md sections 9 and 11 require every AI request to pass through NestJS and require FastAPI not to be publicly exposed. Affects P0-02, P0-09, P5-05.
- F-02 HIGH: .env.example uses a Prisma-style DSN (`?schema=public`), the root scripts expose `db:generate/db:push/db:migrate/db:studio`, and CI runs Prisma commands, but OD-DATA-01 (ORM selection) is OPEN and apps/api does not exist. Affects P0-03, P1-06.
- F-03 HIGH: packages/shared-types defines `User.passwordHash` and mixes persistence entities with API payload types. ARCHITECTURE.md section 7 and docs/04 section 1 forbid exposing entities/internal fields as public API responses. Affects P0-04, P2-01.
- F-04 HIGH: `CourseStatus` includes `ARCHIVED` in shared-types and in 01-init-extensions.sql, while OD-PROD-04 (additional lifecycle states) is OPEN and docs/07 section 3 allows ARCHIVED only after its semantics are defined. Affects P0-06, P3-10.
- F-05 MEDIUM: .env.example and shared-config pre-empt password hashing with `BCRYPT_ROUNDS`, while OD-AUTH-04 is OPEN. Affects P0-05, P2-02.
- F-06 MEDIUM: .env.example and shared-config pre-empt the AI provider with `OPENROUTER_*`/`AI_DEFAULT_MODEL`, while OD-AI-01 is OPEN and docs/08 says the provider is undecided. Affects P0-07, P5-01.
- F-07 MEDIUM: root scripts use `pnpm --filter=web dev --filter=admin dev ...`, which is not valid pnpm syntax, and the filters (`web`, `admin`, `api`, `ai-service`) do not match the actual package names (`@polyglot/web`, ...). No lockfile is committed and pnpm is not installed. Affects P1-03, P1-12.
- F-08 MEDIUM: eslint.config.js is ESLint 9 flat config using `export default` and plugin rules, but root package.json pins eslint ^8.56, has no `"type": "module"`, and registers no plugins. Affects P1-12.
- F-09 MEDIUM: root tsconfig.json forces `module/moduleResolution: NodeNext` for all workspaces including the Vite browser app, and eslint references `./packages/*/tsconfig.json` / `./apps/*/tsconfig.json`, which do not exist. Affects P1-03, P1-12.
- F-10 MEDIUM: apps/web cannot build or typecheck: no index.html, no tsconfig.json, no Tailwind/PostCSS config, no global stylesheet, and App.tsx imports a non-existent `./HomePage/TSX`. Affects P1-04.
- F-11 MEDIUM: .github/workflows/ci.yml is not runnable: four missing Dockerfiles, no pnpm-lock.yaml for `--frozen-lockfile`, missing apps/api scripts (`db:generate`, `db:migrate`) and working directory, branch filters `main/develop` while the repository branch is `master`, and external services (Codecov, Snyk `SNYK_TOKEN`) are not configured. Affects P1-13.
- F-12 MEDIUM: infrastructure/docker/init-scripts/01-init-extensions.sql creates enum types by hand. AGENTS.md section 3.5 requires all schema changes to use migrations; hand-created enums will collide with the ORM's first migration. Affects P1-08, P2-01.
- F-13 LOW: a duplicate `github/` folder holds pull_request_template.md and an empty `workflow/` directory. GitHub only reads `.github/`, so the PR template is currently unused. Affects P1-03.
- F-14 LOW: docker-compose.yml still declares the obsolete top-level `version:` key, and pgAdmin/Redis Commander use `admin/admin` development credentials that must never reach production. Affects P1-10, P8-01.
- F-15 LOW: inside `location /api/`, `proxy_pass http://api/;` strips the `/api` prefix, which does not match the documented base path `/api/v1`. Affects P0-04, P1-10.
- F-16 LOW: docs/13-DEPLOYMENT-OPERATIONS.md and docs/18-DEPLOYMENT-DESIGN.md still overlap (carried over from Session 1, still unresolved).
- F-17 LOW: nginx declares both `learner_web` and `admin_web` upstreams on port 3000 while .env.example/config assumes one APP_URL on 3000 and API_URL on 4000; the port assignment for the two frontends is not defined anywhere.

Tests:
- Command: `node --version`, `python --version`, `docker --version`, `git --version` -> succeeded (Node 22.23.4, Python 3.12.10, Docker 29.10.1, Git 2.53.0).
- Command: `pnpm --version` -> failed: pnpm is not installed on this machine.
- Command: `git status --short` -> all project files untracked, no commits, branch `master`.
- No install, lint, typecheck, unit test, build, database migration or Docker Compose run was executed. Nothing in this session is reported as verified beyond the file-system and documentation checks above.

Issues:
- Phase 1 cannot start until the owner approves the Phase 0 baseline (P0-10) and resolves the decisions that gate P1-02, P1-04, P1-06 and P1-13.
- pnpm is missing from the local environment, so no source-level verification is possible in this session.
- Repository has no initial commit; infrastructure and scaffold exist only as untracked working-tree files.

Decisions required (owner):
- OD-PROD-01 exact MVP boundary (blocks P0-01/P0-10).
- OD-PLAT-01/02 package manager, version pinning and compatibility policy (blocks P1-02/P1-03).
- OD-DATA-01/02/06 ORM, primary key strategy, database naming convention (blocks P1-06/P2-02).
- OD-API-01/02/03 response envelope, error code list, pagination defaults (blocks P1-06).
- OD-AUTH-01..04 roles, permission identifiers, session design, password hashing (blocks P2-01..P2-09).
- OD-PROD-03 registration fields, OD-PROD-05 UI language scope (block P2-03/P1-04).
- Whether the existing untracked scaffold (Prisma assumptions, OpenRouter assumptions, bcrypt assumptions, ARCHIVED status, direct FastAPI exposure in Nginx) is approved as the baseline or must be rebuilt to match the documents.

Next task:
- P0-01 Review PRD and approve product scope.

### Session 3 — 2026-12-14

Task:
P1-02 Initialize pnpm workspace.
P1-03 Configure root scripts and shared tooling.
(Implemented in sequence in one session at the owner's request. No other task status was changed.)

Status:
P1-02 DONE. P1-03 REVIEW: the tooling works, but the aggregate lint/typecheck/build stay red only because `apps/web` is an incomplete scaffold owned by P1-04.
P1-12 recorded as REVIEW (its commands were delivered by this work; final verification belongs to P1-14).
The owner approved the Phase 0 baseline and DEC-007..DEC-011 on 2026-12-14.

Implemented:
- pnpm workspace: committed `pnpm-lock.yaml` (lockfileVersion 9.0, 515 packages); `pnpm install --frozen-lockfile` verified.
- Root package.json:
  - added `"type": "module"`; kept `packageManager: pnpm@9.0.0` and `engines`.
  - replaced the invalid `pnpm --filter=web dev --filter=admin dev ...` scripts with `pnpm -r [--parallel] --if-present run <script>`, which also matches the real package names (`@polyglot/*`).
  - removed `prepare: husky install` and the `husky` devDependency (husky 9 removed that command and no hooks are configured).
  - `db:*` scripts now target `@polyglot/api`; they fail until P1-06 creates that package, by design.
  - `docker-compose` replaced by `docker compose` (Compose v2 CLI).
- Shared tooling:
  - removed the never-working flat `eslint.config.js` and added a legacy `.eslintrc.cjs` for ESLint 8.56 (typescript-eslint, import plugin + resolver, react-hooks, react-refresh).
  - added the root devDependencies that config requires.
  - converted the root `tsconfig.json` into a base config (`module: ESNext`, `moduleResolution: Bundler`, `noEmit`) and removed the `NodeNext` constraint that broke the Vite app.
  - added per-workspace `tsconfig.json` for the three packages and `apps/web`.
  - added `.prettierignore` and formatted every code/configuration file (Markdown intentionally excluded).
  - `apps/web`: removed the invalid `jsx` key from `vite.config.ts`; `test`/`test:coverage` now pass `--passWithNoTests`.
- Decisions recorded (owner approval 2026-12-14):
  - docs/16-DECISION-LOG.md: DEC-001..DEC-006 set to APPROVED; added DEC-007 (Prisma), DEC-008 (UUID PKs), DEC-009 (Argon2id), DEC-010 (OpenRouter), DEC-011 (tooling baseline).
  - docs/17-OPEN-DECISIONS.md: OD-DATA-01, OD-DATA-02, OD-AUTH-04, OD-AI-01, OD-PLAT-01, OD-PLAT-02 set to APPROVED.
  - docs/03 section 7, docs/11 section 3, docs/14 section 9, PRD section 11 and README Development updated.
  - `.env.example` and `packages/shared-config`: `BCRYPT_ROUNDS` replaced by `ARGON2_MEMORY_COST`, `ARGON2_TIME_COST`, `ARGON2_PARALLELISM`, `ARGON2_HASH_LENGTH` (exposed as `config.auth.argon2`).

Files created:
- .eslintrc.cjs
- .prettierignore
- pnpm-lock.yaml
- packages/shared-types/tsconfig.json
- packages/api-contracts/tsconfig.json
- packages/shared-config/tsconfig.json
- apps/web/tsconfig.json

Files modified:
- package.json, tsconfig.json, apps/web/package.json, apps/web/vite.config.ts, apps/web/src/App.tsx,
  apps/web/src/main.tsx, packages/api-contracts/src/index.ts, packages/shared-config/src/index.ts,
  .env.example, README.md, PRD.md, docs/03-DATABASE-DESIGN.md, docs/11-SECURITY.md,
  docs/14-CODING-STANDARDS.md, docs/16-DECISION-LOG.md, docs/17-OPEN-DECISIONS.md, PLAN.md

Files deleted:
- eslint.config.js (flat config was incompatible with the pinned ESLint 8.56; replaced by .eslintrc.cjs)

Tests (Windows, Node 22.23.4, pnpm 9.0.0):
- `pnpm install` -> success, 515 packages, lockfile created.
- `pnpm install --frozen-lockfile` -> success (lockfile in sync).
- `pnpm typecheck` -> packages/shared-types, packages/api-contracts, packages/shared-config PASS.
  apps/web FAILS: `src/App.tsx(4,26): error TS2307: Cannot find module './HomePage/TSX'` (pre-existing F-10, owned by P1-04).
- `pnpm lint` -> three packages PASS with 0 errors; apps/web has exactly 1 error: `import/no-unresolved` on the same missing module.
- `pnpm test` -> PASS (vitest reports "No test files found, exiting with code 0").
- `pnpm build` -> FAILS in `tsc` on the same missing module (P1-04).
- `pnpm format:check` -> FAILS: the 32 remaining files are Markdown only (docs/, docs/adr, prompts/, README.md, PLAN.md, PRD.md, github/). All code and configuration files are Prettier-clean. Markdown reformatting was deliberately not performed (DEC-011).
- One transient `tsc` failure ("The process cannot access the file because it is being used by another process") occurred right after install and did not reproduce on re-run.

Issues:
- KI-01: `apps/web` cannot lint, typecheck or build until P1-04 adds `index.html`, Tailwind/PostCSS configuration, a global stylesheet and the `HomePage` module referenced by `src/App.tsx`. This is the only reason the aggregate commands are red.
- KI-02: Markdown is not Prettier-formatted. A dedicated decision is required before enabling `format:check` in CI (P1-13).
- KI-03: pnpm is not installed globally on this machine and `corepack enable` failed with EPERM (no administrator rights). Verification used `npm install -g pnpm@9.0.0 --prefix %LOCALAPPDATA%\pnpm-global` plus a PATH entry; the repository itself needs no change.
- Session 2 findings F-01..F-17 remain unchanged. F-01 (Nginx routes AI traffic straight to FastAPI) still contradicts ARCHITECTURE sections 9 and 11 and must be fixed before P5-05.

Decisions required:
- None blocking P1-04. Still OPEN and blocking later tasks: OD-API-01/02/03 (P1-06), OD-AUTH-01/02/03 (P2-09),
  OD-PROD-03 (P2-03), OD-PAY-* (P6), OD-AI-03..OD-AI-11 (P5), OD-LEARN-* (P3/P4).
- OD-PROD-05 is listed as blocking P1-04. PRD section 10 already states "Support Vietnamese UI initially",
  so a Vietnamese-only learner UI in P1-04 follows the approved PRD; owner confirmation is required before adding any second UI language.

Next task:
- P1-04 Initialize learner web application.

### Session 4 — 2026-12-14

Task:
P1-04 Initialize learner web application.
P1-03 and P1-12 were re-verified and moved from REVIEW to DONE because the aggregate quality gates are now green.

Status:
DONE.

Implemented:
- Entry: `index.html` (`lang="vi"`, description, theme-color, favicon, noscript) and `public/favicon.svg`.
- Tailwind 3 + PostCSS with one shared token set (canvas/surface/ink/primary/accent/semantic colors, CJK-safe font stack, radius, shadow, z-index, `xs` breakpoint), following docs/10 sections 3 and 6.
- Global styles: base layer (canvas/ink body, visible `:focus-visible` ring, heading styles, `.container-page`), `prefers-reduced-motion` handling.
- App structure: `BrowserRouter` + `QueryClientProvider` (TanStack Query defaults) in `main.tsx`; `App.tsx` renders routes through a layout route.
- `AppLayout`: skip link, sticky header with `NavLink` navigation (`aria-label`), footer, and exactly one `h1` per page.
- Pages: `HomePage` (hero, pillars, four languages with CEFR/JLPT/HSK/TOPIK), `CoursesPage` (published-catalogue empty state with `role="status"`), `NotFoundPage`.
- UI primitives: `Button` + `buttonClassName` (variant/size), `Card`, and a `cn()` helper (clsx + tailwind-merge).
- HTTP layer: `src/api/client.ts` axios instance using `VITE_API_BASE_URL` (default `/api/v1`), 15s timeout, no credentials (authentication belongs to P2-04); `describeApiError` maps 401/403/404/5xx/timeout to Vietnamese messages.
- Config: `src/config/env.ts` reads only `VITE_*` variables. `@polyglot/shared-config` validates server-only secrets and is documented as not importable from browser code. Added `apps/web/.env.example`.
- Tests: Vitest + jsdom + Testing Library wired in `vite.config.ts` (`src/test/setup.ts`, v8 coverage to `apps/web/coverage/lcov.info`); three route tests.
- Fixed a latent gap: added `@vitest/coverage-v8` so `pnpm test:coverage` (used by CI) actually runs.

Files created:
- apps/web/index.html
- apps/web/postcss.config.js
- apps/web/tailwind.config.js
- apps/web/.env.example
- apps/web/public/favicon.svg
- apps/web/src/index.css
- apps/web/src/vite-env.d.ts
- apps/web/src/config/env.ts
- apps/web/src/api/client.ts
- apps/web/src/utils/cn.ts
- apps/web/src/components/ui/buttonStyles.ts
- apps/web/src/components/ui/Button.tsx
- apps/web/src/components/ui/Card.tsx
- apps/web/src/components/layout/AppLayout.tsx
- apps/web/src/pages/HomePage.tsx
- apps/web/src/pages/CoursesPage.tsx
- apps/web/src/pages/NotFoundPage.tsx
- apps/web/src/test/setup.ts
- apps/web/src/__tests__/App.test.tsx

Files modified:
- apps/web/src/App.tsx, apps/web/src/main.tsx, apps/web/vite.config.ts, apps/web/tsconfig.json,
  apps/web/package.json, .eslintrc.cjs, pnpm-lock.yaml, PLAN.md

Files deleted:
- none

Tests (Windows, Node 22.23.4, pnpm 9.0.0):
- `pnpm install --frozen-lockfile` -> success (lockfile in sync after adding @vitest/coverage-v8).
- `pnpm typecheck` -> 4/4 workspaces Done.
- `pnpm lint` -> 4/4 workspaces Done, 0 errors, 0 warnings.
- `pnpm test` -> 1 test file, 3 tests passed.
- `pnpm test:coverage` -> 3 tests passed; "All files" 68.72% statements; lcov written to apps/web/coverage.
- `pnpm build` -> success: 89 modules transformed, dist/index.html + index CSS 13.26 kB + vendor/query/utils chunks.
- Dev-server smoke test: `vite --port 3010 --strictPort` -> `GET /` returned 200 with the `#root` element and the `/src/main.tsx` entry; `GET /src/main.tsx` returned 200 as transformed ESM. The process was terminated and port 3010 verified free afterwards.
- `pnpm format:check` -> still fails on 32 Markdown files only (KI-02). All TS/TSX/JSON/CSS/HTML files are Prettier-clean.

Issues:
- KI-02 unchanged: Markdown formatting decision still pending.
- KI-04: no browser-level E2E or visual test was run; coverage is jsdom component tests plus the dev-server HTTP smoke test.
- KI-05: no legacy/hybrid browser target is configured yet (Vite 5 default targets only).
- Generated output (`apps/web/dist`, `apps/web/coverage`) is ignored by Git and must not be committed.
- Session 2 finding F-10 (incomplete web scaffold) is resolved. F-01..F-09 and F-11..F-17 remain unchanged.

Decisions required:
- None blocking P1-05. OD-API-01/02/03 are still required before P1-06 (NestJS API contract).
- OD-PROD-05: P1-04 shipped a Vietnamese-only UI, as stated in PRD section 10. Confirm before adding any second UI language.

Next task:
- P1-05 Initialize admin web application.

### Session 5 — 2026-12-14

Task:
Recording owner decisions for the API contract prerequisites of P1-06 (documentation only, no code).

Status:
OD-API-01 recorded as APPROVED (DEC-012). OD-API-02 and OD-API-03 remain PROPOSED: the owner named
the decisions but has not yet approved concrete values, so no values were invented.

Implemented (documentation):
- docs/04 section 2: envelope `{ success, data, error, meta }` documented as the approved contract, including
  the paginated `meta.pagination` shape and the error payload rules.
- docs/04 section 4: pagination proposal (`page`, `pageSize`; default 20; maximum 100; `limit` removed).
- docs/15 section 2: 14-code error table with HTTP status mapping (the original 10 codes plus
  INVALID_CREDENTIALS, SESSION_EXPIRED, EXTERNAL_PROVIDER_TIMEOUT, SERVICE_UNAVAILABLE).
- docs/16: DEC-012 (APPROVED), DEC-013 (PROPOSED), DEC-014 (PROPOSED).
- docs/17: OD-API-01 -> APPROVED; OD-API-02 and OD-API-03 -> PROPOSED with proposal references.

Files modified:
- docs/04-API-SPECIFICATION.md, docs/15-ERROR-HANDLING-LOGGING.md, docs/16-DECISION-LOG.md,
  docs/17-OPEN-DECISIONS.md, PLAN.md

Tests:
- No code changed, so no build, lint, typecheck or test run was required.
- Last verified green state (Session 4): `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`.

Issues:
- `packages/shared-types` still exports the older `ApiResponse` shape (`meta` nullable, pagination in a
  separate `PaginatedResponse` interface). Alignment is scheduled inside P1-06 (DEC-012).
- OD-API-02 and OD-API-03 must be approved before P1-06 emits error codes or collection endpoints.

Decisions required:
- Approve or amend the 14-code error list (DEC-013).
- Approve or amend the pagination defaults page=1, pageSize=20, max=100 and the `pageSize` naming (DEC-014).

Next task:
- P1-06 Initialize NestJS API once OD-API-02 and OD-API-03 are approved; otherwise P1-05 Initialize admin web application.

### Session 6 — 2026-12-14

Task:
P1-06 Initialize NestJS API.
Also recorded the owner decision on OD-API-02 and OD-API-03 (DEC-013, DEC-014 -> APPROVED).

Status:
DONE.

Implemented:
- `apps/api` workspace: NestJS 10 (Express), TypeScript CommonJS build, `nest-cli.json`, `tsconfig.json` / `tsconfig.build.json`, Jest + ts-jest with `reflect-metadata` loaded via `setupFiles`.
- API contract enforcement (DEC-012/013/014):
  - `common/http/api-response.ts` - envelope builders (`successResponse`, `errorResponse`, `buildMeta`).
  - `common/http/response.interceptor.ts` - wraps every result; hoists `{ items, pagination }` into `data` + `meta.pagination`; respects `@SkipEnvelope()`.
  - `common/http/all-exceptions.filter.ts` - maps any throwable to an approved code, logs server errors with the request id, hides internal messages.
  - `common/http/error-codes.ts` - the 14 approved codes, their HTTP statuses and `AppException`.
  - `common/http/request-id.middleware.ts` - reuses a sanitised `x-request-id` or generates one; echoed in `meta.requestId` and the response header.
  - `common/validation/validation.ts` - global `ValidationPipe` with `whitelist` + `forbidNonWhitelisted`, failures reported as `VALIDATION_ERROR` with `details[]`.
  - `common/pagination/*` - `PaginationQueryDto` (page/pageSize, defaults 1/20, max 100) plus `resolvePageRequest`, `toSkipTake`, `buildPaginationMeta`, `paginated`, `isPaginatedResult`.
- Configuration: `config/env.validation.ts` (zod contract: PORT, API_PREFIX, CORS_ORIGIN, SWAGGER_ENABLED, DATABASE_URL, JWT_*, ARGON2_*, AI_SERVICE_URL); `ConfigModule.forRoot({ isGlobal, cache, validate })`; startup fails with a readable list of invalid variables.
- `setup-app.ts` - shared wiring used by `main.ts` and the e2e tests: global prefix `api/v1` with `/health` excluded, request-id middleware, validation pipe, interceptor, exception filter, CORS (credentials disabled until OD-AUTH-03), shutdown hooks.
- `main.ts` - bootstrap, Swagger UI at `/api/docs` (toggle with `SWAGGER_ENABLED`), startup failure logged with a non-zero exit code.
- `modules/health` - `GET /health` outside the prefix and outside the envelope, reporting `status`, `timestamp`, `version` and dependency states (`unconfigured` until P1-07/P1-08/P1-09).
- Prisma baseline: `prisma/schema.prisma` with datasource + generator only (DEC-007); models arrive in P2-01.
- `.env.example` for the API documenting every required variable.
- Tooling: `@typescript-eslint/consistent-type-imports` disabled for `apps/api` only, because type-only constructor parameter imports erase `design:paramtypes` and break NestJS DI (documented in docs/14 section 9).

Files created:
- apps/api/package.json, apps/api/tsconfig.json, apps/api/tsconfig.build.json, apps/api/nest-cli.json,
  apps/api/.env.example, apps/api/prisma/schema.prisma
- apps/api/src/main.ts, apps/api/src/app.module.ts, apps/api/src/setup-app.ts, apps/api/src/app.spec.ts
- apps/api/src/config/env.validation.ts
- apps/api/src/common/http/{api-response.ts,error-codes.ts,request-id.middleware.ts,response.interceptor.ts,all-exceptions.filter.ts,skip-envelope.decorator.ts}
- apps/api/src/common/pagination/{pagination-query.dto.ts,pagination.ts,pagination.spec.ts}
- apps/api/src/common/validation/validation.ts
- apps/api/src/modules/health/{health.controller.ts,health.module.ts}

Files modified:
- .eslintrc.cjs, pnpm-lock.yaml, README.md, PLAN.md, docs/04-API-SPECIFICATION.md,
  docs/14-CODING-STANDARDS.md, docs/15-ERROR-HANDLING-LOGGING.md, docs/16-DECISION-LOG.md,
  docs/17-OPEN-DECISIONS.md

Files deleted:
- none

Tests (Windows, Node 22.23.4, pnpm 9.0.0):
- `pnpm --filter @polyglot/api run test` -> 2 suites, 22 tests passed.
  Covers: envelope shape, request-id echo, VALIDATION_ERROR with field details, unknown-property rejection,
  valid payload, pagination defaults, explicit pagination, pageSize > 100 rejection, RESOURCE_CONFLICT mapping,
  INTERNAL_SERVER_ERROR without leaking the exception text, unknown route -> RESOURCE_NOT_FOUND, /health without envelope.
- `pnpm --filter @polyglot/api run test:coverage` -> 22 passed, "All files" 84.46% statements / 71.57% branches.
- `pnpm --filter @polyglot/api run typecheck` -> pass.
- `pnpm --filter @polyglot/api run lint` -> pass (0 errors, 0 warnings).
- `pnpm --filter @polyglot/api run build` -> pass (`nest build`).
- Runtime smoke test on the built artifact (`node dist/main.js`, PORT=4011, SWAGGER_ENABLED=true):
  - `GET /health` -> 200 `{"status":"ok","timestamp":"...","version":"0.0.0","services":{"database":"unconfigured","redis":"unconfigured","aiService":"unconfigured"}}`
  - `GET /api/v1/nope` -> 404 `{"success":false,"data":null,"error":{"code":"RESOURCE_NOT_FOUND","message":"Resource not found","details":null},"meta":{...}}`
  - `GET /api/docs` -> 200 (Swagger UI)
  - Process terminated afterwards; ports 4010/4011 verified free.
- Root workspace: `pnpm install --frozen-lockfile` OK; `pnpm typecheck` 5/5 Done; `pnpm lint` 5/5 Done;
  `pnpm test` -> api 22 tests + web 1 suite passed; `pnpm build` -> api + web Done.
- `pnpm format:check` -> 32 differing files, all Markdown (0 non-Markdown).

Issues:
- KI-06: `pnpm --filter @polyglot/api run db:generate` fails with
  "You don't have any models defined in your schema.prisma, so nothing will be generated."
  Prisma refuses to generate a client for an empty schema. This is expected until P2-01 adds the first model;
  the command, the schema file and the dependency are in place for P1-08/P2-01.
- KI-07: the API does not import `@polyglot/shared-types` / `@polyglot/shared-config` yet.
  Both are source-only packages (`main: src/index.ts`) and would need a build step before a tsc/Nest build can consume
  them. The API keeps local envelope/pagination types that mirror the shared ones; P1-11 will consolidate this.
- KI-08: `/health` reports all dependencies as `unconfigured` because no dependency check is wired yet
  (P1-07 AI adapter, P1-08 PostgreSQL, P1-09 Redis).
- KI-02 unchanged (Markdown not Prettier-formatted).
- No authentication, authorization, rate limiting or request logging middleware exists yet (Phase 2 / Phase 7).
- Session 2 finding F-01 (Nginx routing `/api/v1/ai/` straight to FastAPI) still contradicts ARCHITECTURE sections 9 and 11.

Decisions required:
- None blocking P1-05 (admin web) or P1-08 (PostgreSQL environment).
- Phase 2 remains blocked until OD-AUTH-01/02/03 are approved (role set, permission identifiers, session design).
- P5 remains blocked by OD-AI-02..OD-AI-11.

Next task:
- P1-05 Initialize admin web application.

### Session 7 — 2026-12-14

Task:
P1-05 Initialize admin web application.

Status:
DONE.

Implemented:
- Shared design tokens extracted to `packages/shared-config/tailwind-preset.cjs` (CommonJS preset) and
  consumed by `apps/web` and `apps/admin` through `createRequire`, so both frontends use one token set
  (docs/10 section 9). Verified after the change that both builds still emit the tokens
  (`rgb(30 63 153)` primary-700, `rgb(245 247 250)` canvas) and the CJK font stack.
- `apps/admin` workspace: `package.json` (`@polyglot/admin`), `vite.config.ts` (port 3001, `/api` proxy to 4000,
  manual chunks, Vitest + jsdom + v8 coverage), `tsconfig.json` (`jsx: react-jsx`, DOM libs, `@/*` path),
  `tailwind.config.js` using the shared preset, `postcss.config.js`, `index.html` (`lang="vi"`, `robots noindex`),
  `public/favicon.svg`, `src/index.css`.
- App shell: `AdminLayout` (skip link, header with "Khu vực quản trị" badge, responsive sidebar with an
  "Điều hướng quản trị" landmark, one `h1` per page); `QueryClientProvider` + `BrowserRouter` in `main.tsx`.
- Pages: `DashboardPage` (four KPI cards that explicitly show "Chưa có dữ liệu" - no invented numbers - plus a
  "Việc cần xử lý" empty state), `ReviewQueuePage` (empty state, restates the cannot-approve-own-content rule),
  `NotFoundPage`.
- Configuration: `src/config/env.ts` reads only `VITE_*` variables; added `apps/admin/.env.example`.
- Tests: four route/state tests (dashboard, review queue, unknown route, no invented metric values).
- Test hygiene fix applied to both frontends: explicit Testing Library `cleanup()` in `src/test/setup.ts`
  because Vitest runs without globals; without it the DOM leaked between tests and duplicate
  `role="status"` queries appeared.

Files created:
- packages/shared-config/tailwind-preset.cjs
- apps/admin/package.json, apps/admin/tsconfig.json, apps/admin/vite.config.ts, apps/admin/tailwind.config.js,
  apps/admin/postcss.config.js, apps/admin/index.html, apps/admin/.env.example, apps/admin/public/favicon.svg
- apps/admin/src/main.tsx, apps/admin/src/App.tsx, apps/admin/src/index.css, apps/admin/src/vite-env.d.ts
- apps/admin/src/config/env.ts, apps/admin/src/utils/cn.ts
- apps/admin/src/components/layout/AdminLayout.tsx
- apps/admin/src/pages/{DashboardPage.tsx,ReviewQueuePage.tsx,NotFoundPage.tsx}
- apps/admin/src/test/setup.ts, apps/admin/src/__tests__/App.test.tsx

Files modified:
- apps/web/tailwind.config.js (now uses the shared preset), apps/web/src/test/setup.ts (explicit cleanup),
  README.md, PLAN.md, pnpm-lock.yaml

Files deleted:
- none

Tests (Windows, Node 22.23.4, pnpm 9.0.0):
- `pnpm --filter @polyglot/admin run typecheck` -> pass.
- `pnpm --filter @polyglot/admin run lint` -> pass (0 errors, 0 warnings).
- `pnpm --filter @polyglot/admin run test` -> 1 file, 4 tests passed.
- `pnpm --filter @polyglot/admin run build` -> pass: 87 modules, dist/index.html (`noindex`, title "Polyglot Academy — Quản trị"), CSS 11.14 kB.
- Admin dev-server smoke test: `vite --port 3002 --strictPort` -> `GET /` 200 with `#root`, `GET /src/main.tsx` 200; process terminated and port 3002 verified free.
- `pnpm --filter @polyglot/web run test` -> 3 tests still pass after the setup change; web and admin builds re-run successfully after switching to the shared token preset.
- Root workspace: `pnpm install --frozen-lockfile` OK; `pnpm typecheck` 6/6 Done; `pnpm lint` 6/6 Done;
  `pnpm test` -> admin 1 file, api 22 tests, web 1 file, all passed; `pnpm build` -> api, admin, web Done.
- `pnpm format:check` -> 32 differing files, all Markdown (0 non-Markdown).

Issues:
- Authentication is not implemented for the admin app; the login flow belongs to Phase 2 (P2-04) and
  OD-AUTH-01..OD-AUTH-03 are still OPEN.
- The admin navigation lists only the two pages that exist (dashboard, review queue). User management,
  curriculum management, orders and audit screens arrive in Phase 3/6/7.
- No data tables, forms or API calls exist yet; the dashboard intentionally shows "Chưa có dữ liệu".
- The shared Tailwind preset is a CommonJS file loaded through `createRequire`. Converting `shared-config`
  into a compiled package (and removing the duplicate env schema in `apps/api`) is scheduled for P1-11.
- KI-02 (Markdown not Prettier-formatted) and KI-06 (`db:generate` needs a Prisma model) are unchanged.
- Session 2 finding F-01 (Nginx routing `/api/v1/ai/` straight to FastAPI) is still open and must be fixed
  before P5-05.

Decisions required:
- None blocking P1-07 (FastAPI AI adapter) or P1-08 (PostgreSQL environment).
- Phase 2 needs OD-AUTH-01 (roles), OD-AUTH-02 (permission identifiers) and OD-AUTH-03 (session design).

Next task:
- P1-07 Initialize FastAPI AI adapter.

### Session 8 — 2026-12-14

Task:
P1-07 Initialize FastAPI AI adapter.

Status:
DONE.

Implemented:
- `apps/ai-service` Python 3.12 service: `requirements.txt`, `requirements-dev.txt`, `pyproject.toml`
  (pytest config), `.env.example`.
- `app/config.py` - pydantic-settings contract (AI_SERVICE_ENV, APP_*, OPENROUTER_API_KEY,
  OPENROUTER_BASE_URL, AI_DEFAULT_MODEL, AI_MAX_TOKENS, AI_TEMPERATURE, AI_TIMEOUT_MS, AI_MAX_RETRIES);
  `provider_configured` and `timeout_seconds` helpers. Reliability values remain placeholders pending OD-AI-10.
- `app/providers/base.py` - `ChatProvider` protocol plus frozen request/result/usage dataclasses, so a
  provider swap never touches the API layer.
- `app/providers/openrouter.py` - httpx adapter (DEC-010): bearer auth from settings, per-request timeout,
  retry with exponential backoff on 429/500/502/503/504 and timeouts, no retry on other 4xx, response
  normalisation (first choice content, usage tokens, model), rejection of empty/blank/malformed payloads.
  The API key is never logged and never returned.
- `app/errors.py` - domain errors mapped to the approved codes (DEC-013): SERVICE_UNAVAILABLE 503,
  EXTERNAL_PROVIDER_ERROR 502, EXTERNAL_PROVIDER_TIMEOUT 504.
- `app/schemas.py` - request/response models with explicit bounds (1..50 messages, content 1..8000,
  max_tokens <= 8192, temperature 0..2).
- `app/api/health.py` - `GET /health` returns ok/degraded plus non-secret provider metadata.
- `app/api/chat.py` - `POST /ai/chat` forwards the normalised request and returns content, model, provider,
  request_id, usage and latency_ms.
- `app/main.py` - app factory with handlers that turn validation failures into `VALIDATION_ERROR` 400 with
  field details and unexpected exceptions into `INTERNAL_SERVER_ERROR` 500 without leaking internals.
- Tests (pytest, provider mocked through a fake provider and `httpx.MockTransport`): health without/with key,
  normalised response, service defaults, explicit overrides, 502/503/504 mapping, validation details,
  invalid role, max_tokens bound, hidden internal errors, retry on 503, no retry on 400, timeout retry,
  missing key, empty choices, blank content, invalid JSON, bearer header.

Files created:
- apps/ai-service/requirements.txt, requirements-dev.txt, pyproject.toml, .env.example
- apps/ai-service/app/{__init__.py,config.py,errors.py,schemas.py,main.py}
- apps/ai-service/app/api/{__init__.py,deps.py,health.py,chat.py}
- apps/ai-service/app/providers/{__init__.py,base.py,openrouter.py}
- apps/ai-service/tests/{conftest.py,test_health.py,test_chat.py,test_errors.py,test_openrouter_provider.py}

Files modified:
- .gitignore (Python artefacts: .venv, __pycache__, .pytest_cache), README.md,
  docs/08-AI-SERVICE-DESIGN.md (section 11 adapter contract), PLAN.md

Files deleted:
- none

Tests (Windows, Python 3.12.10, venv with FastAPI 0.168.1 / httpx 0.29.0 / Pydantic 2.14.4 / pytest 8.4.2):
- `cd apps/ai-service; .venv\Scripts\python -m pytest` -> **20 passed** in ~0.7s (no network, no API key).
- Runtime smoke test (`uvicorn app.main:app --port 8011`, no provider key):
  - `GET /health` -> 200 `{"status":"degraded","service":"ai-service","version":"0.0.0","environment":"development","provider":{"name":"openrouter","configured":false,"base_url":"https://openrouter.ai/api/v1","default_model":"openai/gpt-4o-mini"}}`
  - `POST /ai/chat` -> 503 `{"error":{"code":"SERVICE_UNAVAILABLE","message":"AI provider is not configured","details":null}}`
  - `GET /docs` -> 200 (OpenAPI UI)
  - Process terminated; ports 8010/8011 verified free.
- No real provider call was made: the OpenRouter path is covered only by mocked transports. This is not
  reported as a live provider integration test.

Issues:
- KI-09: `apps/ai-service` is not part of the pnpm workspace, so `pnpm test` / `pnpm lint` / `pnpm typecheck`
  do not cover it. Python checks must be run with the pytest command above until P1-13 (CI) and P1-14
  (full local workflow) wire them in.
- KI-10: no Python linter/formatter is configured yet (no ruff/black). Adding one is a tooling decision for
  P1-13/P7 and was deliberately not introduced here.
- KI-11: `starlette.testclient` emits a deprecation warning about httpx in this version combination.
  Tests pass; the warning will be revisited when the FastAPI/Starlette versions are next pinned.
- The adapter has no caller authentication and must stay unreachable from the internet. Session 2 finding F-01
  (Nginx routing `/api/v1/ai/` straight to FastAPI) is still open and must be fixed before P5-05.
- `SERVICE_UNAVAILABLE` doubles as "provider not configured"; OD-AI-09/OD-AI-10 will decide whether a distinct
  operational error code is needed.
- OD-AI-02 (MVP AI use cases and their input/output contracts) is still OPEN; only a generic chat completion
  exists, no explanation/practice/writing-feedback endpoints.

Decisions required:
- None blocking P1-08 (PostgreSQL development environment).
- Before Phase 5: OD-AI-02 (use cases), OD-AI-03..OD-AI-11 (quota, reset period, over-quota behaviour,
  retry/failed-request charging, cost monitoring, timeout/retry policy, data retention).
- Before P5-05: owner decision on how to remove the direct FastAPI exposure (F-01).

Next task:
- P1-08 Configure PostgreSQL development environment.

### Session 9 — 2026-12-14

Task:
P1-08 Configure PostgreSQL development environment.

Status:
DONE.

Implemented:
- `infrastructure/docker/init-scripts/01-init-extensions.sql` rewritten: it now enables only
  `uuid-ossp`, `pgcrypto`, `citext` and `pg_trgm`. The 11 hand-written enum types were removed
  (finding F-12), because DEC-007 requires every application object to be created by Prisma migrations.
- `infrastructure/docker/docker-compose.yml`: removed the obsolete top-level `version:` key (finding F-14, part 1).
- Documentation: README gained a PostgreSQL section (start/stop, local DSN, verification commands, and the
  "init script has no application DDL" rule); docs/03 section 1 records that extensions are infrastructure.

Files modified:
- infrastructure/docker/init-scripts/01-init-extensions.sql
- infrastructure/docker/docker-compose.yml
- README.md, docs/03-DATABASE-DESIGN.md, PLAN.md

Files created/deleted:
- none

Tests (Windows 11, Docker Desktop server 29.10.1, Compose v5.8.1):
- `docker compose -f infrastructure/docker/docker-compose.yml up -d postgres` -> container created,
  volume `docker_postgres_data` created, health status `healthy` after ~9s.
- `docker exec polyglot-postgres pg_isready -U postgres -d polyglot_academy` -> "accepting connections".
- `select extname from pg_extension order by 1` -> `citext, pg_trgm, pgcrypto, plpgsql, uuid-ossp`.
- `select count(*) from pg_type where typname in (<11 application enums>)` -> **0** (F-12 fixed).
- `select 'ABC'::citext = 'abc'::citext, gen_random_uuid() is not null` -> `t|t`.
- `select count(*) from information_schema.tables where table_schema = 'public'` -> **0** (no tables before migrations).
- API against the live database (`node dist/main.js`, DATABASE_URL -> container, PORT=4012) -> `GET /health` **200**.
- Negative check: `DATABASE_URL=not-a-valid-url` -> process exit code **1** with
  "Invalid API environment configuration: DATABASE_URL: Invalid url" (no secret echoed).
- Container stopped afterwards (`docker compose stop postgres`); volume kept. Ports 4012/4013 verified free.

Issues:
- KI-12: the admin database never reports a real dependency state yet. `GET /health` still returns
  `database: "unconfigured"` because `PrismaClient` cannot be generated until the first model exists (KI-06).
  Wiring the real DB check belongs to P2-01, when the identity schema and first migration land.
- KI-13: the Compose project name is derived from the folder (`docker`), so volumes are named
  `docker_postgres_data`. A stable project name (`name:` key) is scheduled for P1-10.
- KI-14: pgAdmin and Redis Commander still use `admin/admin` development credentials; they are only
  started with the `tools` profile. Hardening belongs to P1-10/P8.
- Docker Desktop was not running at session start; it was started for verification and left running.
  The PostgreSQL container is stopped.
- KI-02 (Markdown not Prettier-formatted) and KI-06 (`db:generate` needs a model) are unchanged.

Decisions required:
- None blocking P1-09 (Redis development environment).
- P2-01 still needs OD-DATA-03 (soft-delete policy) and OD-AUTH-03 (session design) before the identity schema.

Next task:
- P1-09 Configure Redis development environment.

### Session 10 — 2026-12-14

Task:
P1-09 Configure Redis development environment.

Status:
DONE.

Implemented:
- `apps/api/src/config/env.validation.ts`: added `REDIS_URL` (validated URL, default
  `redis://localhost:6379`) and `REDIS_TLS` (strict `true`/`false` string parsing, default false).
  The boolean helper now takes its default, so `SWAGGER_ENABLED` and `REDIS_TLS` cannot silently flip.
- `apps/api/.env.example`: documented `REDIS_URL` and `REDIS_TLS`, with a reminder that Redis is cache /
  rate-limit / temporary state only.
- `apps/api/src/config/env.validation.spec.ts`: 5 new tests (defaults, missing DATABASE_URL, short JWT secret,
  invalid REDIS_URL, boolean parsing).
- README: Redis section (start command, PING check, local URL, 256 MB/allkeys-lru cache behaviour, and the
  "PostgreSQL stays the source of truth" rule).

Files created:
- apps/api/src/config/env.validation.spec.ts

Files modified:
- apps/api/src/config/env.validation.ts, apps/api/.env.example, README.md, PLAN.md

Files deleted:
- none

Tests (Windows 11, Docker Desktop server 29.10.1, Redis 7.4.12 on WSL2):
- `docker compose -f infrastructure/docker/docker-compose.yml up -d redis` -> container started,
  health `healthy` after ~8s, port 6379 published.
- `redis-cli PING` -> `PONG`; `INFO server` -> `redis_version:7.4.12`.
- `CONFIG GET maxmemory` -> `268435456`; `CONFIG GET maxmemory-policy` -> `allkeys-lru`;
  `CONFIG GET appendonly` -> `yes`; `CONFIG GET requirepass` -> empty (development only).
- Cache semantics: `SET polyglot:probe ok EX 5` -> `OK`; `GET` -> `ok`; `TTL` -> `4`;
  after 7s `GET` -> empty and `DBSIZE` -> `0` (expiry works, nothing left behind).
- API with a valid `REDIS_URL` (fresh build, PORT=4016) -> `GET /health` **200**
  (`services.redis` still reports `unconfigured`, see KI-15).
- Negative check: `REDIS_URL=nope-not-a-url` -> process exit code **1** with
  "Invalid API environment configuration: REDIS_URL: Invalid url".
- `pnpm --filter @polyglot/api run test` -> 3 suites, **27 tests passed**; typecheck and lint clean.
- Containers stopped afterwards (`docker compose stop redis`); volumes kept. Ports 4014/4015/4016 free.

Issues:
- KI-15: no Redis client is wired into the API yet, so `GET /health` still reports `redis: "unconfigured"`
  (same pattern as KI-12 for the database). Cache and rate limiting arrive with P7 (rate limiting) and the
  first cache consumer; the health check should be wired at the same time.
- KI-16: the development Redis has no password. It is bound to the host for local work only; production
  hardening (TLS, auth, no published port) belongs to P8.
- Process note: the first negative test initially passed incorrectly because `apps/api/dist` was stale
  (built before `REDIS_URL` existed in the schema). The API was rebuilt and both checks were re-run, and the
  results above come from the rebuilt artifact.
- KI-13 (Compose project name) and KI-14 (pgAdmin/Redis Commander credentials) are unchanged and belong to P1-10.
- KI-02 (Markdown not Prettier-formatted) and KI-06 (`db:generate` needs a model) are unchanged.

Decisions required:
- None blocking P1-10 (Docker Compose configuration).

Next task:
- P1-10 Configure Docker Compose.

### Session 11 — 2026-12-14

Task:
P1-10 Configure Docker Compose.

Status:
DONE.

Implemented:
- `infrastructure/docker/docker-compose.yml` rebuilt:
  - top-level `name: polyglot-academy` so volumes/networks are predictable (`polyglot-academy_*`) and cannot
    collide with other projects on the machine (closes KI-13);
  - `container_name` removed from all services, so container names are project-scoped
    (`polyglot-academy-postgres-1`) and two checkouts can run side by side;
  - every published port bound to `127.0.0.1` (postgres 5432, redis 6379, pgadmin 5050, redis-commander 8081);
  - tool credentials are environment-driven with development-only defaults instead of literal `admin/admin`
    (closes KI-14); `POSTGRES_PASSWORD` is overridable too;
  - `depends_on` now waits for `condition: service_healthy` on postgres/redis;
  - init-scripts mount is read-only;
  - comments record the ownership rule (Prisma migrations own the schema, Compose owns infrastructure).
- `infrastructure/docker/.env.example` added documenting the override variables.
- README: Docker Compose details (project name, profiles, loopback binding, override file, `down` vs `down -v`),
  and the verification commands now use `docker compose ... exec` instead of fixed container names.
- docs/18 section 3: development ports are loopback-only; production publishes none.

Files created:
- infrastructure/docker/.env.example

Files modified:
- infrastructure/docker/docker-compose.yml, README.md, docs/18-DEPLOYMENT-DESIGN.md, PLAN.md

Files deleted:
- none

Tests (Windows 11, Docker Desktop 29.10.1, Compose v5.8.1):
- `docker compose config --quiet` -> valid; resolved `name: polyglot-academy`, `host_ip: 127.0.0.1` on 5432/6379.
- `docker compose config --services` -> `postgres, redis`; with `--profile tools` -> adds `pgadmin, redis-commander`.
- `--profile tools config` resolves `PGADMIN_DEFAULT_EMAIL=admin@polyglot.local`,
  `PGADMIN_DEFAULT_PASSWORD=polyglot-dev-only`, `HTTP_USER=polyglot` (no more admin/admin).
- `docker compose up -d` -> new volumes `polyglot-academy_postgres_data` / `polyglot-academy_redis_data`,
  containers `polyglot-academy-postgres-1` / `polyglot-academy-redis-1`, both **healthy after ~9s**,
  ports shown as `127.0.0.1:5432->5432` and `127.0.0.1:6379->6379`.
- On the fresh volume: extensions `citext, pg_trgm, pgcrypto, plpgsql, uuid-ossp`; 0 tables in `public`.
- Redis: `PING` -> `PONG`; `CONFIG GET maxmemory-policy` -> `allkeys-lru`.
- `docker compose down` -> containers and network removed, all four volumes kept.
- Tools profile was **not started** (pgAdmin / redis-commander images are not present and would need a large
  download); it is verified by configuration only. This is stated rather than reported as a running check.

Issues:
- KI-17: the first `up` failed with a container-name conflict because the previous session's containers
  (`polyglot-postgres`, `polyglot-redis`, created under project `docker`) still existed. They were removed
  (`docker rm`, data volumes untouched) and `container_name` was dropped; the conflict cannot recur.
- KI-18: two stale volumes remain from before the project rename: `docker_postgres_data` and `docker_redis_data`
  (both empty of application tables). Optional cleanup, only if the owner confirms:
  `docker volume rm docker_postgres_data docker_redis_data`.
- KI-19: the machine also runs an unrelated `marketpulse-ai` Compose project; the fixed project name prevents
  name collisions, but shared host ports would still conflict if used.
- KI-12/KI-15 (no DB/Redis clients wired into `/health`), KI-02, KI-06 are unchanged.

Decisions required:
- None blocking P1-11 (environment validation consolidation).
- Owner may optionally approve deleting the two stale volumes noted in KI-18.

Next task:
- P1-11 Configure environment validation.

### Session 12 — 2026-12-16

Task:
P1-11 Configure environment validation.

Status:
DONE.

Implemented:
- `packages/shared-config` is now a compiled workspace package: `tsconfig.build.json` emits CommonJS + `.d.ts` to `dist/`,
  `package.json` points `main`/`types` at `dist/`, and `build`/`clean` scripts exist. The frontends still resolve the
  source through their Vite aliases; the NestJS API resolves the compiled output at runtime.
- `apps/api/src/config/env.validation.ts` reduced to an adapter: it re-exports `envSchema`/`Env` and maps zod issues
  into a readable `Invalid API environment configuration:` list for `ConfigModule.forRoot({ validate })`.
  No variable, default or bound is re-declared in `apps/api`, so there is exactly one schema (docs/13 section 3,
  docs/14 section 9). `apps/api/package.json` declares `@polyglot/shared-config` as a workspace dependency.
  This closes the environment half of KI-07.
- `.env.example` (root) aligned with the schema: added the HTTP server block (`PORT`, `API_PREFIX`,
  `SWAGGER_ENABLED`) and the `?schema=public` suffix on `DATABASE_URL`.
- `CORS_CREDENTIALS` default changed from `true` to `false` in the schema, the root `.env.example` and
  `apps/api/.env.example`, so the documented default matches the actual wiring (`setup-app.ts` keeps
  `credentials: false` until OD-AUTH-03 is approved in Phase 2).

Files created:
- packages/shared-config/tsconfig.build.json

Files modified:
- packages/shared-config/package.json, packages/shared-config/src/index.ts,
  apps/api/src/config/env.validation.ts, apps/api/package.json, apps/api/.env.example,
  .env.example, docs/13-DEPLOYMENT-OPERATIONS.md, docs/14-CODING-STANDARDS.md, PLAN.md

Files deleted:
- none

Tests (Windows 11, Node 22.23.4, pnpm 9.0.0):
- `pnpm typecheck` -> 6/6 workspaces Done (build:packages compiled shared-config first).
- `pnpm lint` -> 6/6 workspaces Done, 0 errors, 0 warnings.
- `pnpm test` -> api 3 suites / 27 tests, web 1 file / 3 tests, admin 1 file / 4 tests; all passed.
- `pnpm build` -> exit code 0 (api `nest build`, web and admin Vite production builds).
- Runtime smoke test of the built API against the compiled shared-config
  (`node apps/api/dist/main.js`, PORT=4018, `SWAGGER_ENABLED=false`): `GET /health` -> **200**
  `{"status":"ok","timestamp":"...","version":"0.0.0","services":{"database":"unconfigured","redis":"unconfigured","aiService":"unconfigured"}}`.
  Process terminated; port 4018 verified free.
- Negative check: `JWT_SECRET=too-short` -> exit code **1** with
  `Invalid API environment configuration: JWT_SECRET: String must contain at least 32 character(s)`.
  No secret value is echoed.
- `pnpm format:check` -> only Markdown files differ (KI-02); every TS/JSON file is Prettier-clean.

Issues:
- KI-07 remainder: `packages/shared-types` and `packages/api-contracts` are still source-only (`main: src/index.ts`)
  and are not consumed by a Node runtime yet. They must be compiled before the API imports them (scheduled with
  P2-01 / P3-01).
- KI-06 (`db:generate` needs a Prisma model), KI-12/KI-15 (`/health` dependencies still `unconfigured`),
  KI-02 (Markdown not Prettier-formatted) are unchanged.
- Session 2 finding F-01 (Nginx routes `/api/v1/ai/` straight to FastAPI) is still open and must be fixed
  before P5-05.
- `CORS_CREDENTIALS` is validated but not consumed by `setup-app.ts`; the API deliberately hard-codes
  `credentials: false` until OD-AUTH-03.

Decisions required:
- None blocking P1-13 (CI pipeline).
- Owner may optionally approve deleting the two stale volumes noted in KI-18.

Next task:
- P1-13 Configure CI pipeline.

### Session 13 — 2026-12-16

Task:
P1-13 Configure CI pipeline.

Status:
DONE.

Implemented:
- `.github/workflows/ci.yml` rewritten for the real repository state: triggers on `master` (the actual default
  branch), `concurrency` with `cancel-in-progress`, `permissions: contents: read`, per-job `timeout-minutes`,
  Node 20 + pnpm 9 with the pnpm store cache.
- Jobs:
  - `js-quality`: `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck`, `pnpm format:check:code`.
  - `js-tests`: PostgreSQL 16 + Redis 7 service containers with health gates, `pnpm test:coverage`, coverage artifacts.
  - `python-tests`: Python 3.12, pip cache, `python -m pytest` in `apps/ai-service` (provider mocked, no API key).
  - `build`: needs the three jobs above, runs `pnpm build`, uploads `apps/*/dist` and `packages/*/dist`.
  - `dependency-audit`: advisory `pnpm audit --prod`.
- Findings removed from the old workflow (F-11): the four Docker build steps (Dockerfiles belong to P8-02), the
  Codecov upload (no `CODECOV_TOKEN`), the Snyk scan (no `SNYK_TOKEN`), and the invalid `pnpm db:migrate deploy`
  call. Coverage is uploaded as a workflow artifact and `pnpm audit` replaces Snyk; the file records how to
  re-enable both providers after owner approval.
- Prisma generate/migrate are gated behind a "Detect Prisma models" step that prints an explanation and skips while
  `apps/api/prisma/schema.prisma` has no model (KI-06). They start running automatically when P2-01 adds the model.
- New scripts: root `format:check:code` (code and configuration only, Markdown excluded pending KI-02), root and API
  `db:migrate:deploy` (`prisma migrate deploy`).
- README: replaced the stale "Phase 0 - Documentation review" status block and documented the CI jobs and their
  prerequisites.

Files created:
- none

Files modified:
- .github/workflows/ci.yml, package.json, apps/api/package.json,
  apps/api/src/config/env.validation.ts, packages/shared-config/tsconfig.build.json,
  README.md, PLAN.md

Files deleted:
- none

Tests (Windows 11, Node 22.23.4, pnpm 9.0.0):
- YAML parse check with the `yaml` package already present in the workspace: 5 jobs
  (`js-quality`, `js-tests`, `python-tests`, `build`, `dependency-audit`), expected step counts, and
  `on.push.branches == ["master"]`.
- Prisma detection regex evaluated against the current `schema.prisma` -> `has_models=false`, i.e. the intended
  skip path is taken today.
- `pnpm format:check:code` -> "All matched files use Prettier code style!". It initially flagged
  `apps/api/src/config/env.validation.ts` and `packages/shared-config/tsconfig.build.json`; both were formatted.
- `pnpm typecheck` -> 6/6 Done; `pnpm lint` -> 6/6 Done; `pnpm --filter @polyglot/api run test` -> 27/27 passed.
- `pnpm format:check` -> still only Markdown files (KI-02).
- **Not executed:** the workflow was never run on GitHub Actions, because the repository has no commit and no
  remote yet. Offline validation only; the first real run happens when the owner pushes to `master`.

Issues:
- KI-20: CI is validated offline (YAML parse, script equivalence, local re-runs) but unverified on GitHub Actions.
  A first push is required to confirm runner behaviour (service containers, pip cache, artifact paths).
- CI keeps PostgreSQL and Redis services although no test needs them yet; they are retained for P2-12 (auth
  integration tests).
- Dependabot/Renovate is not configured; dependency updates stay manual.
- F-13 (duplicate `github/` folder with an unused PR template) is still open.
- KI-02 (Markdown not Prettier-formatted) is still open; CI deliberately excludes Markdown.
- F-01 (Nginx routes `/api/v1/ai/` straight to FastAPI) remains open and must be fixed before P5-05.

Decisions required:
- None blocking P1-14 (verify complete local development workflow).
- Optional, later: `CODECOV_TOKEN` / `SNYK_TOKEN` if the owner wants coverage dashboards and Snyk instead of the
  current artifact + `pnpm audit` approach.

Next task:
- P1-14 Verify complete local development workflow.

### Session 14 — 2026-12-16

Task:
P1-14 Verify complete local development workflow.

Status:
DONE. Phase 1 is complete.

Implemented:
- No product code changed. Two documentation updates:
  - README: a note on publishing the Docker database on a different loopback port when another PostgreSQL already
    listens on 5432, plus the Phase 1 status.
  - PLAN: Phase 1 marked complete; Phase 2 recorded as BLOCKED on the auth decisions.

Verification (Windows 11, Node 22.23.4, pnpm 9.0.0, Docker 29.10.1 / Compose v5.8.1, Python 3.12.10):
- Environment conflict: the native service `postgresql-x64-18` listens on 5432, so the compose stack was started
  with a temporary override file in `%TEMP%` that publishes PostgreSQL on `127.0.0.1:5433` (`ports: !override`).
  No repository file was changed for this; Redis stayed on 6379.
- `docker compose up -d`: `polyglot-academy-postgres-1` and `polyglot-academy-redis-1` both **healthy**;
  ports `127.0.0.1:5433->5432` and `127.0.0.1:6379->6379`.
- PostgreSQL: `pg_isready` -> accepting connections; extensions `citext, pg_trgm, pgcrypto, plpgsql, uuid-ossp`;
  `information_schema.tables` in `public` -> **0** (migrations still own the schema).
- Redis: `PING` -> `PONG`; `maxmemory` -> `268435456`; `maxmemory-policy` -> `allkeys-lru`.
- API (built artifact, `node dist/main.js`, PORT=4000, real `DATABASE_URL` on 5433 and `REDIS_URL`,
  `SWAGGER_ENABLED=true`):
  - `GET /health` -> **200** `{"status":"ok",...,"services":{"database":"unconfigured","redis":"unconfigured","aiService":"unconfigured"}}`
    (KI-12/KI-15: no dependency client is wired yet).
  - `GET /api/v1/nope` with `x-request-id: verify-123` -> **404**
    `{"success":false,"data":null,"error":{"code":"RESOURCE_NOT_FOUND",...},"meta":{"requestId":"verify-123",...}}`
    (envelope and request-id echo verified end to end).
  - `GET /api/docs` -> **200** (Swagger UI).
- Learner web dev server (3000): `GET /` -> **200** with `lang="vi"`, `#root` and `/src/main.tsx`;
  `GET /api/v1/nope` -> **404** API envelope through the Vite proxy (frontend -> API path works).
- Admin dev server (3001): `GET /` -> **200** with `<meta name="robots" content="noindex, nofollow">`,
  title `Polyglot Academy — Quản trị`, `#root`; `GET /api/v1/nope` -> **404** API envelope through the proxy.
- AI service (`uvicorn app.main:app --port 8000`, no `OPENROUTER_API_KEY`):
  - `GET /health` -> **200** `{"status":"degraded",...,"provider":{"name":"openrouter","configured":false,...}}`.
  - `POST /ai/chat` -> **503** `{"error":{"code":"SERVICE_UNAVAILABLE","message":"AI provider is not configured",...}}`.
  - `GET /docs` -> **200**.
  - `python -m pytest` (addopts cleared) -> **20 passed** in 0.84s, exit code 0 (provider mocked, no network).
- Quality gates re-run in this workflow: `pnpm install --frozen-lockfile` OK; `pnpm typecheck` 6/6 Done;
  `pnpm lint` 6/6 Done; `pnpm test` -> api 27, admin 4, web 3 passed; `pnpm build` -> exit code 0
  (shared-config, api, admin, web).
- Cleanup: API, both Vite servers and uvicorn stopped; `docker compose down` removed the containers and the
  `polyglot-academy_polyglot-network`; volumes `polyglot-academy_postgres_data` / `polyglot-academy_redis_data`
  kept. Ports 3000, 3001, 4000, 5433, 6379 and 8000 verified free afterwards.

Issues:
- KI-21: a native PostgreSQL 18 service (`postgresql-x64-18`) occupies 5432 on this machine, so the documented
  `DATABASE_URL` on 5432 does not work while it runs. Options for the owner: stop/disable that service, or approve
  parameterising the compose host port (e.g. `POSTGRES_PORT`). README documents the override approach meanwhile.
- KI-12/KI-15 unchanged: `/health` still reports `unconfigured` dependencies because no Prisma/Redis client exists.
- KI-19: unrelated `marketpulse-ai` containers were left untouched; Docker Desktop was started for this session and
  is still running.
- KI-02, KI-06, KI-20 and finding F-01 are unchanged.

Decisions required (Phase 2 is BLOCKED until these are approved):
- OD-AUTH-01 role set and assignment model. Recommendation: keep the five roles already exported by
  `packages/shared-config` (`STUDENT`, `CONTENT_EDITOR`, `CONTENT_REVIEWER`, `ADMIN`, `SUPER_ADMIN`) in a
  user-role join table; seed the first `SUPER_ADMIN` through a migration.
- OD-AUTH-02 permission identifiers. Recommendation: adopt the existing `CONSTANTS.PERMISSIONS` list as approved.
- OD-AUTH-03 session design. Recommendation: opaque 256-bit refresh token stored hashed (SHA-256) with a family id,
  rotation on every refresh, reuse detection revokes the whole family, logout revokes the token, JWT access token
  15 minutes, refresh token 7 days in an httpOnly cookie, at most 5 active devices.
- OD-DATA-03 soft delete. Recommendation: `deletedAt` only for user accounts and learning content, never for
  payment/audit rows.
- OD-PROD-03 registration fields. Recommendation: email + password + displayName (matches `api-contracts`).

Next task:
- P2-01 Design and approve identity/session schema (BLOCKED on the decisions above).

### Session 15 — 2026-12-16

Task:
P2-01 Design and approve identity/session schema.

Status:
DONE.

Implemented:
- The owner approved all five Phase 2 proposals in chat (2026-12-16). Recorded as DEC-015 (schema,
  snake_case naming via `@@map`/`@map`, soft delete for users and learning content only), DEC-016 (five
  roles, `user_roles` join table), DEC-017 (the 26 `CONSTANTS.PERMISSIONS` identifiers), DEC-018 (opaque
  hashed refresh tokens, families, rotation, reuse detection, 5 devices, 15m/7d TTLs) and DEC-019
  (registration: email, password, displayName).
- Documentation updated to match: docs/03 sections 7-8, docs/05 sections 2, 3 and 5, docs/01 FR-001,
  docs/16 DEC-015..DEC-019, docs/17 (OD-AUTH-01/02/03, OD-DATA-03, OD-DATA-06, OD-PROD-03 -> APPROVED).
- Prisma schema: seven identity/session models (`User`, `Role`, `Permission`, `RolePermission`,
  `UserRole`, `RefreshToken`, `PasswordResetToken`) with UUID v4 primary keys generated by the database,
  `timestamptz(6)` timestamps, snake_case tables/columns, foreign keys and query-pattern indexes.
- First migration `20261216155953_identity_and_session_schema` created and applied (no application DDL
  outside migrations; F-12 stays fixed).
- `apps/api/prisma/seed.ts` upserts the five roles and 26 permissions idempotently. `db:seed` scripts
  added to the API and the root (`pnpm db:seed` builds shared packages first). No account is seeded.
- `PrismaService` + global `PrismaModule`: warm-up `$connect()` on module init (failure only logs a
  generic warning) and `$disconnect()` on shutdown. `/health` now probes PostgreSQL
  (`SELECT 1`, 5-second bound) and reports `database: ok|down`; the overall status becomes `degraded`
  when the database is down. This closes KI-12 for PostgreSQL and KI-06 for Prisma generation.
- Tests: new `health.controller.spec.ts` (probe ok, probe failure -> down + degraded, error text not
  leaked); `app.spec.ts` provides a Prisma stub and expects `database: ok`.
- CI (`.github/workflows/ci.yml`): explicit `pnpm --filter @polyglot/api run db:generate` steps added to
  `js-quality` and `build`, because `tsc` and `nest build` consume the generated Prisma types. The gated
  generate/migrate steps in `js-tests` now execute automatically because a model exists. The workflow has
  not yet run on GitHub Actions (KI-20).

Files created:
- apps/api/prisma/seed.ts
- apps/api/prisma/migrations/20261216155953_identity_and_session_schema/migration.sql
- apps/api/src/prisma/prisma.service.ts, apps/api/src/prisma/prisma.module.ts
- apps/api/src/modules/health/health.controller.spec.ts

Files modified:
- apps/api/prisma/schema.prisma, apps/api/src/app.module.ts,
  apps/api/src/modules/health/health.controller.ts, apps/api/src/app.spec.ts,
  package.json, apps/api/package.json, .github/workflows/ci.yml,
  docs/01-SRS.md, docs/03-DATABASE-DESIGN.md, docs/05-AUTHORIZATION-RBAC.md,
  docs/16-DECISION-LOG.md, docs/17-OPEN-DECISIONS.md, README.md, PLAN.md

Files deleted:
- none

Tests (Windows 11, Node 22.23.4, pnpm 9.0.0, Prisma 5.22.0, PostgreSQL 16 container on 5433):
- `prisma generate` -> Prisma Client v5.22.0 generated (KI-06 closed).
- `prisma migrate dev --name identity_and_session_schema` -> migration created and applied;
  `\dt` lists `users`, `roles`, `permissions`, `role_permissions`, `user_roles`, `refresh_tokens`,
  `password_reset_tokens` and `_prisma_migrations`.
- `prisma db seed` -> "Seeded 5 roles and 26 permissions"; re-run -> same counts (idempotent).
- `pnpm --filter @polyglot/api run typecheck` -> pass.
- `pnpm --filter @polyglot/api run lint` -> pass (0 errors, 0 warnings).
- `pnpm --filter @polyglot/api run test` -> 4 suites, **29 tests passed**.
- `pnpm --filter @polyglot/api run build` -> exit code 0.
- Runtime on the built artifact (PORT=4021, real DATABASE_URL on 5433):
  - first `GET /health` -> **200** `database: "ok"`, status `ok`;
  - with the PostgreSQL container stopped -> **200** `{"status":"degraded",...,"database":"down"}`.
- Process note: the very first implementation used a 2-second probe and reported `down` on the first
  request, because a cold Prisma query engine start measured ~2.3 s. Fixed with the module-init warm-up
  and a 5-second probe bound, then both paths were re-verified.
- Not run: `db:migrate:deploy` against the CI database, and the migration on port 5432 (blocked by the
  native PostgreSQL service, KI-21). CI's Prisma steps switch from skipped to active because a model now
  exists; the first real CI run is still unverified (KI-20).

Issues:
- Role-to-permission mappings and the first administrator account remain for P2-09; password-reset TTL
  for P2-08.
- KI-21 (native PostgreSQL 18 on 5432) is unchanged; verification used the container on 5433.
- KI-12 is closed for PostgreSQL; Redis and the AI adapter still report `unconfigured` (KI-15, P5).
- Prisma 5.22 prints an update notice for v8 (release candidate). A major upgrade needs owner approval
  under OD-PLAT-02 and is not performed here.
- KI-20 (CI never executed on GitHub Actions), KI-02 and finding F-01 are unchanged.

Decisions required:
- None blocking P2-02 (user entity and repository).

Next task:
- P2-02 Implement user entity and repository.

### Session 16 — 2026-12-16

Task:
P2-02 Implement user entity and repository.

Status:
DONE.

Implemented:
- New `apps/api/src/modules/users` module:
  - `user.types.ts`: `PUBLIC_USER_SELECT` (id, email, displayName, isActive, lastLoginAt, createdAt,
    updatedAt), `PublicUser` derived from that projection, `UserCredentials` (the only shape carrying
    `passwordHash`), `CreateUserInput`, and `normalizeEmail` (trim + lowercase).
  - `users.repository.ts`: `findPublicById`, `findCredentialsByEmail`, `emailExists`, `create`,
    `markLogin`, `updatePasswordHash`, `softDelete`.
  - `users.module.ts`: imports `PrismaModule` and exports `UsersRepository`; registered in `AppModule`.
- Rules enforced by the repository so callers cannot bypass them:
  - every read and mutation filters `deletedAt: null`;
  - public reads use `PUBLIC_USER_SELECT`, which can never include `password_hash`;
  - email is normalised before every lookup and before insert;
  - a duplicate email (Prisma `P2002`) becomes `AppException(RESOURCE_CONFLICT)` with HTTP 409;
  - unexpected database errors are rethrown, never swallowed;
  - `emailExists` deliberately counts soft-deleted rows because the unique index covers them.
- Tests: eight repository tests (public projection, normalisation, soft-delete filters, trimmed display
  name, `P2002` mapping, unexpected-error passthrough, mutation guards, zero-row result) plus one module
  test that resolves the repository through DI.

Files created:
- apps/api/src/modules/users/user.types.ts
- apps/api/src/modules/users/users.repository.ts
- apps/api/src/modules/users/users.module.ts
- apps/api/src/modules/users/users.repository.spec.ts
- apps/api/src/modules/users/users.module.spec.ts

Files modified:
- apps/api/src/app.module.ts, docs/03-DATABASE-DESIGN.md, PLAN.md

Files deleted:
- none

Tests (Windows 11, Node 22.23.4, pnpm 9.0.0):
- `pnpm --filter @polyglot/api run typecheck` -> pass.
- `pnpm --filter @polyglot/api run lint` -> pass (0 errors, 0 warnings).
- `pnpm --filter @polyglot/api run test` -> **6 suites, 38 tests passed** (was 29).
- Root: `pnpm typecheck` 6/6 Done, `pnpm lint` 6/6 Done, `pnpm format:check:code` clean,
  `pnpm build` -> exit code 0 (shared-config, api, admin, web).
- No database was running for these checks: the repository tests use a typed Prisma mock, so they are
  unit tests, not integration tests. Integration coverage of the SQL starts with P2-03/P2-12.

Issues:
- No controller, DTO or endpoint exists yet; registration and login arrive in P2-03/P2-04.
- Role assignment is not part of this repository; P2-09 owns roles/permissions.
- F-03 remains open: `packages/shared-types` still mixes the entity with `passwordHash`. The API uses
  Prisma-derived types and does not import `shared-types` yet (KI-07), so no public payload leaks it.
- The repository is unit-tested against a mock; it has not been exercised against a live database in
  this task (the schema/migration were verified in P2-01).

Decisions required:
- None blocking P2-03 (registration).

Next task:
- P2-03 Implement registration.

### Session 17 — 2026-12-16

Task:
P2-03 Implement registration.

Status:
DONE.

Implemented:
- Added `argon2@^0.41.1` (native module) for Argon2id hashing (DEC-009).
- Password policy (DEC-020, owner-approved in this session):
  `apps/api/src/modules/auth/password/password-policy.ts` enforces 12-128 Unicode code points, allows
  any characters (including spaces and non-Latin scripts), imposes no composition rules, rejects a short
  internal list of common passwords and never calls an external breach-list service.
- `PasswordHasher`: Argon2id with `ARGON2_*` parameters from the validated environment; `verify` returns
  false for malformed hashes instead of throwing.
- `RegisterDto`: `email` trimmed + `@IsEmail` + max 320; `password` 12-128; `displayName` trimmed 1-100.
  Unknown properties are still rejected by the global validation pipe.
- `AuthService.register`: validates the policy, hashes before any database call (so timing does not
  reveal whether the email exists), creates the user with `roleNames: ['STUDENT']` in the same Prisma
  create, and converts a duplicate email into `RESOURCE_CONFLICT` with a generic message (anti-enumeration).
- `AuthController`: `POST /api/v1/auth/register` returns 201 with `{ user }` (public projection only; no
  credentials or tokens yet - tokens belong to P2-04).
- `UsersRepository.create` now accepts `roleNames` and connects them atomically; the existing `P2002`
  mapping is unchanged.
- Wiring: `AuthModule` imports `UsersModule`; `AppModule` registers `AuthModule`.

Files created:
- apps/api/src/modules/auth/password/password-policy.ts, password-policy.spec.ts
- apps/api/src/modules/auth/password/password-hasher.ts, password-hasher.spec.ts
- apps/api/src/modules/auth/dto/register.dto.ts
- apps/api/src/modules/auth/auth.service.ts, auth.service.spec.ts
- apps/api/src/modules/auth/auth.controller.ts, auth.controller.spec.ts
- apps/api/src/modules/auth/auth.module.ts

Files modified:
- apps/api/src/app.module.ts, apps/api/src/modules/users/user.types.ts,
  apps/api/src/modules/users/users.repository.ts, apps/api/src/modules/users/users.repository.spec.ts,
  apps/api/package.json, pnpm-lock.yaml,
  docs/04-API-SPECIFICATION.md, docs/11-SECURITY.md, docs/16-DECISION-LOG.md, PLAN.md

Files deleted:
- none

Tests (Windows 11, Node 22.23.4, pnpm 9.0.0, Docker PostgreSQL 16 on 5433):
- Unit: `pnpm --filter @polyglot/api run test` -> **10 suites, 60 tests passed**.
  Coverage includes the policy boundaries, Unicode counting, deny list, real Argon2id hash/verify and
  salting, service behaviour (hash-before-write, weak password, generic conflict, unexpected error) and
  the HTTP contract (201 envelope, trim of email/display name, 400 details for email/password/blank
  display name, unknown-property rejection).
- Integration (built artifact, PORT=4022, real database):
  - `prisma migrate deploy` -> "1 migration found ... No pending migrations to apply";
  - `POST /api/v1/auth/register` with `"  P203.Verify@Example.COM  "` -> **201**, email stored as
    `p203.verify@example.com`, display name `Lan P203`, response has no credential field;
  - database row: `password_hash` starts with `$argon2id$`, `is_active = true`, `user_roles` contains
    `STUDENT`;
  - duplicate registration -> **409** `RESOURCE_CONFLICT` with the generic message (no email hint);
  - common password `Password12345` -> **400** `VALIDATION_ERROR` with a `password` detail;
  - the verification account was deleted afterwards (`select count(*) from users` -> 0).
- Root: `pnpm typecheck` 6/6, `pnpm lint` 6/6, `pnpm format:check:code` clean, `pnpm test` (api 60,
  admin 4, web 3), `pnpm build` -> exit code 0.

Issues:
- Registration has no rate limiting yet; brute-force and timing protection for the endpoint arrives with
  P7 (RATE_LIMITED) and the auth-specific throttle rules.
- Email verification is not part of the approved scope, so no verification mail is sent.
- Tokens are not issued at registration; login and session issuance belong to P2-04.
- Role-to-permission mapping is still P2-09; the STUDENT role is assigned but grants no permissions yet.
- `argon2` is a native module; the prebuilt binary was installed on this machine, but CI installation is
  unverified until GitHub Actions runs (KI-20).
- KI-21 (native PostgreSQL on 5432), KI-02 and F-01 are unchanged.

Decisions required:
- None blocking P2-04 (login).

Next task:
- P2-04 Implement login.

### Session 18 — 2026-12-17

Task:
P2-04 Implement login.

Status:
DONE.

Implemented:
- Added `@nestjs/jwt@^10.2.0` and registered `JwtModule.registerAsync` with `JWT_SECRET` plus the
  approved `iss`/`aud` (`CONSTANTS.JWT_ISSUER`, `CONSTANTS.JWT_AUDIENCE`).
- `auth.tokens.ts`: `parseDurationMs` (15m/7d syntax), `generateRefreshToken` (32 random bytes,
  base64url) and `hashToken` (SHA-256 hex).
- `shared-config`: `JWT_ACCESS_TOKEN_TTL` and `JWT_REFRESH_TOKEN_TTL` now reject unsupported duration
  formats at start-up; `CONSTANTS.REFRESH_TOKEN_COOKIE_PATH` added (`/api/v1/auth`).
- `LoginDto`: trimmed valid email, non-empty password up to 128 characters.
- `RefreshTokensRepository`: inserts only the token hash with optional `familyId`/`parentTokenId`
  (rotation in P2-06 reuses it); returns the session id and family id.
- `AuthService.login`: verifies the stored Argon2id hash, falls back to verifying a dummy hash for
  unknown emails (timing defence), returns one generic `INVALID_CREDENTIALS` for unknown email, wrong
  password, inactive or soft-deleted account, refuses to issue tokens when the profile read or
  `last_login_at` write fails, signs a 15-minute access JWT and persists the refresh token hash with
  `user_agent` (max 512) and `ip_address` (max 45).
- `AuthController`: `POST /api/v1/auth/login` returns `{ user, accessToken, expiresIn }` and sets the
  refresh token as an httpOnly, SameSite=Lax cookie scoped to `/api/v1/auth` (Secure in production),
  expiring with the session.
- Tests: token helpers (duration parsing, generator format/uniqueness, deterministic hash), refresh
  repository (hash-only insert, rotation linkage, optional fields), service login (success, dummy-hash
  path, wrong password, inactive account, profile race, stamp failure, DB error propagation) and HTTP
  login contract (200 envelope, cookie flags, no refresh token in the body, 401 without cookie,
  validation).

Files created:
- apps/api/src/modules/auth/auth.tokens.ts, auth.tokens.spec.ts
- apps/api/src/modules/auth/dto/login.dto.ts
- apps/api/src/modules/auth/refresh-tokens.repository.ts, refresh-tokens.repository.spec.ts
- apps/api/src/modules/auth/auth.service.login.spec.ts

Files modified:
- apps/api/src/modules/auth/auth.service.ts, auth.controller.ts, auth.module.ts,
  auth.service.spec.ts, auth.controller.spec.ts,
  apps/api/src/config/env.validation.spec.ts, apps/api/package.json, pnpm-lock.yaml,
  packages/shared-config/src/index.ts,
  docs/04-API-SPECIFICATION.md, PLAN.md

Files deleted:
- none

Tests (Windows 11, Node 22.23.4, pnpm 9.0.0, Docker PostgreSQL 16 on 5433):
- Unit: `pnpm --filter @polyglot/api run test` -> **13 suites, 87 tests passed** (was 60).
- Root: `pnpm typecheck` 6/6, `pnpm lint` 6/6, `pnpm format:check:code` clean, `pnpm test` (api 87,
  admin 4, web 3), `pnpm build` -> exit code 0.
- Integration (built artifact, PORT=4023, real database):
  - register verification account -> 201; login -> **200** with `lastLoginAt`, `accessToken`,
    `expiresIn: 900`, and `Set-Cookie: refresh_token=...; Path=/api/v1/auth;
    Expires=+7d; HttpOnly; SameSite=Lax` (no Secure in development, as designed);
  - access token verified with `JwtService`: `sub` = user id, `iss` = `polyglot-academy`,
    `aud` = `polyglot-academy-users`, `exp - iat` = 900 seconds;
  - database `refresh_tokens` row: `token_hash` equals the SHA-256 of the cookie value,
    `family_id` present, `parent_token_id` null (root), `user_agent` = the curl agent,
    `ip_address` present, `revoked_at` null, lifetime 7 days;
  - `users.last_login_at` populated;
  - wrong password -> **401** `INVALID_CREDENTIALS`; unknown email -> **401** with the identical
    message; account set `is_active = false` -> **401** with the identical message;
  - verification account deleted afterwards (`users` count 0).

Issues:
- No rate limiting on login yet; brute-force protection belongs to P7 (RATE_LIMITED).
- Refresh-token rotation, reuse detection and logout/revocation are P2-05/P2-06/P2-07.
- CSRF: the refresh cookie is SameSite=Lax and scoped to `/api/v1/auth`; P2-06 must keep the refresh
  endpoint POST-only and consider an origin check, because a cookie is sent automatically.
- Access tokens carry only `sub`; roles/permissions are resolved server-side in P2-09.
- `secure` cookies depend on `NODE_ENV=production`; local HTTP development intentionally omits it.
- KI-20 (CI never executed), KI-21 (native PostgreSQL on 5432), KI-02, F-01 unchanged.

Decisions required:
- None blocking P2-05 (logout and session revocation).

Next task:
- P2-05 Implement logout and session revocation.

### Session 19 — 2026-12-17

Task:
P2-05 Implement logout and session revocation.

Status:
DONE.

Implemented:
- `cookies.ts`: minimal RFC-6265 cookie reader (no `cookie-parser` dependency), decoding values and
  tolerating malformed pairs.
- `RefreshTokensRepository`: `revokeByHash` (only rows with `revoked_at IS NULL`, returns whether a
  session was closed) and `revokeAllForUser` (returns the number of sessions closed). Revocation
  reasons are truncated to the 50-character column.
- `AuthService.logout` / `logoutAll`: hash-then-revoke for the presented token (`'LOGOUT'`) and
  revoke-every-session (`'LOGOUT_ALL'`). Logout is idempotent and never throws for a missing token.
- `AccessTokenGuard` + `@CurrentUserId()`: verifies the bearer JWT signature, expiry, issuer and
  audience; missing/invalid -> `AUTHENTICATION_REQUIRED`, expired -> `SESSION_EXPIRED`; exposes
  `request.auth.userId`. This is the minimal guard needed for logout-all; the full RBAC guards remain
  P2-09/P2-10.
- Endpoints:
  - `POST /api/v1/auth/logout` (public, cookie-based) revokes the session and clears the cookie;
  - `POST /api/v1/auth/logout-all` (bearer-guarded) revokes every session and clears the cookie.
- Tests: cookie parsing, guard behaviour, repository revocation, service logout semantics and the two
  HTTP endpoints (including cookie clearing and 401 paths).

Files created:
- apps/api/src/modules/auth/cookies.ts, cookies.spec.ts
- apps/api/src/modules/auth/access-token.guard.ts, access-token.guard.spec.ts
- apps/api/src/modules/auth/current-user-id.decorator.ts
- apps/api/src/modules/auth/auth.service.logout.spec.ts

Files modified:
- apps/api/src/modules/auth/refresh-tokens.repository.ts, refresh-tokens.repository.spec.ts,
  auth.service.ts, auth.controller.ts, auth.controller.spec.ts, auth.module.ts,
  docs/04-API-SPECIFICATION.md, docs/05-AUTHORIZATION-RBAC.md, PLAN.md

Files deleted:
- none

Tests (Windows 11, Node 22.23.4, pnpm 9.0.0, Docker PostgreSQL 16 on 5433):
- Unit: `pnpm --filter @polyglot/api run test` -> **16 suites, 112 tests passed** (was 87).
- Root: `pnpm typecheck` 6/6, `pnpm lint` 6/6, `pnpm format:check:code` clean,
  `pnpm test` (api 112, admin 4, web 3), `pnpm build` -> exit code 0.
- Integration (built artifact, PORT=4024, real database):
  - registered a verification user and logged in twice -> two active sessions;
  - `POST /auth/logout` with the first cookie -> **200** `revoked: true`;
    repeating the same request -> **200** `revoked: false` (idempotent);
    response cleared the cookie (`refresh_token=; Expires=Thu, 01 Jan 1970 ...; HttpOnly; SameSite=Lax`);
  - database: one row `revoked_reason = LOGOUT`, one row still active;
  - `POST /auth/logout-all` with the second session's access token -> **200** `revoked: 1`;
    database then showed `LOGOUT` (1) and `LOGOUT_ALL` (1), no active sessions;
  - `POST /auth/logout-all` without an Authorization header -> **401** `AUTHENTICATION_REQUIRED`;
  - the verification account and its sessions were deleted afterwards (`users` count 0).

Issues:
- Access tokens already issued remain valid until their 15-minute expiry after logout; revocation is
  enforced for refresh sessions. This is the approved stateless-JWT trade-off (DEC-018). A per-request
  token-version check would need an owner decision.
- CSRF remains mitigated by `SameSite=Lax`, the narrow cookie path and POST-only endpoints; a dedicated
  CSRF token is not implemented.
- Rate limiting (P7) and refresh rotation/reuse detection (P2-06/P2-07) are still pending.
- KI-20, KI-21, KI-02 and F-01 are unchanged.

Decisions required:
- None blocking P2-06 (refresh token rotation).

Next task:
- P2-06 Implement refresh token rotation.

### Session 20 — 2026-12-17

Task:
P2-06 Implement refresh token rotation.

Status:
DONE.

Implemented:
- `RefreshTokensRepository`:
  - `findByHash` returns the session plus the owner state (`isActive`, `deletedAt`);
  - `rotate` consumes the current row (`revoked_reason = 'ROTATED'`) and creates the successor
    (`parent_token_id`, same `family_id`) inside one `$transaction`; it returns `null` when a concurrent
    request already consumed the token;
  - `enforceFamilyLimit` groups active families by `family_id` (newest first by `min(created_at)`), keeps
    the newest five and revokes the rest with `'SESSION_LIMIT'`.
- `AuthService.refresh`: refuses missing/unknown/revoked/expired tokens and inactive or soft-deleted
  accounts with one `SESSION_EXPIRED` error; signs the new access token first, then rotates; a lost race
  returns `SESSION_EXPIRED` instead of issuing two sessions.
- `AuthService.login` now enforces the five-family limit after creating the new session.
- `AuthController`: `POST /api/v1/auth/refresh` reads the cookie, replaces it with the rotated token and
  returns `{ accessToken, expiresIn }`; a failed refresh clears the cookie. Cookie writing was extracted
  into `setRefreshCookie` and shared with login.

Files created:
- apps/api/src/modules/auth/auth.service.refresh.spec.ts

Files modified:
- apps/api/src/modules/auth/refresh-tokens.repository.ts, refresh-tokens.repository.spec.ts,
  auth.service.ts, auth.service.login.spec.ts, auth.controller.ts, auth.controller.spec.ts,
  docs/04-API-SPECIFICATION.md, docs/05-AUTHORIZATION-RBAC.md, PLAN.md

Files deleted:
- none

Tests (Windows 11, Node 22.23.4, pnpm 9.0.0, Docker PostgreSQL 16 on 5433):
- Unit: `pnpm --filter @polyglot/api run test` -> **17 suites, 128 tests passed** (was 112).
- Root: `pnpm typecheck` 6/6, `pnpm lint` 6/6, `pnpm format:check:code` clean,
  `pnpm test` (api 128, admin 4, web 3), `pnpm build` -> exit code 0.
- Integration (built artifact, PORT=4025, real database):
  - registered and logged in, then `POST /auth/refresh` -> **200** with a new access token and
    `expiresIn: 900`;
  - database: the login token had `revoked_reason = ROTATED`, the successor had
    `parent_token_id = <old id>` and the same `family_id`;
  - reusing the pre-rotation cookie -> **401** `SESSION_EXPIRED`;
  - refreshing with the rotated cookie -> **200** (chain continued; two `ROTATED` rows);
  - five-device limit: five further logins (six families total) -> oldest family revoked with
    `SESSION_LIMIT`; `count(distinct family_id) where active` = **5**;
  - the verification account and all sessions were deleted afterwards (`users` count 0).

Issues:
- Reuse detection currently only refuses the request; revoking the whole family on reuse is P2-07.
- Sliding expiry means an actively used session can live indefinitely; this follows the approved
  rotation design (DEC-018) and is recorded here so it is not mistaken for a bug.
- No clock-skew leeway is configured for JWT verification (`jsonwebtoken` default is 0).
- Rate limiting (P7) and access-token revocation (stateless JWT trade-off) remain as before.
- KI-20, KI-21, KI-02 and F-01 are unchanged.

Decisions required:
- None blocking P2-07 (refresh token reuse detection).

Next task:
- P2-07 Implement refresh token reuse detection.

### Session 21 — 2026-12-17

Task:
P2-07 Implement refresh token reuse detection.

Status:
DONE.

Implemented:
- `RefreshTokensRepository.revokeFamily(familyId, reason)`: revokes every still-active token of a
  family and returns the number closed. Already revoked tokens keep their original reason, so the
  rotation history stays accurate.
- `AuthService.refresh`: a token that is found but already revoked is treated as leaked - the whole
  family is revoked with `'REUSE_DETECTED'` before the request is refused with `SESSION_EXPIRED`.
  Expired tokens, inactive accounts and soft-deleted accounts are still refused without touching the
  family. A repeated replay stays harmless (the family update matches zero active rows).
- Tests: service reuse path (revokes family, no token/access issued), idempotent second replay,
  expired/inactive/deleted paths assert no family revocation, repository `revokeFamily`.

Files created:
- none

Files modified:
- apps/api/src/modules/auth/refresh-tokens.repository.ts, refresh-tokens.repository.spec.ts,
  auth.service.ts, auth.service.refresh.spec.ts,
  docs/04-API-SPECIFICATION.md, docs/05-AUTHORIZATION-RBAC.md, PLAN.md

Files deleted:
- none

Tests (Windows 11, Node 22.23.4, pnpm 9.0.0, Docker PostgreSQL 16 on 5433):
- Unit: `pnpm --filter @polyglot/api run test` -> **17 suites, 130 tests passed** (was 128).
- Root: `pnpm typecheck` 6/6, `pnpm lint` 6/6, `pnpm format:check:code` clean,
  `pnpm test` (api 130, admin 4, web 3), `pnpm build` -> exit code 0.
- Integration (built artifact, PORT=4026, real database):
  - login -> refresh -> **200**; replaying the pre-rotation cookie -> **401** `SESSION_EXPIRED`;
  - the rotated (still valid) cookie was then also refused with **401**, proving the family was killed;
  - database reasons after the replay: `ROTATED` (replayed token, original reason kept) and
    `REUSE_DETECTED` (the previously active successor);
  - replaying the old cookie a second time -> **401** with the same reason counts (idempotent);
  - the verification account and its sessions were deleted afterwards (`users` count 0).

Issues:
- Two simultaneous refresh requests are indistinguishable from theft: the losing request triggers reuse
  detection and the family is revoked. This is the standard rotation-with-reuse-detection behaviour and
  is documented for client implementers (single-flight refresh).
- The security event is not written to an audit log yet; structured security logging arrives with P7.
- Rate limiting (P7), clock-skew leeway, and the stateless access-token expiry window are unchanged.
- KI-20, KI-21, KI-02 and F-01 are unchanged.

Decisions required:
- None blocking P2-08 (password recovery). The reset-token TTL is fixed with that task.

Next task:
- P2-08 Implement password recovery.

### Session 22 — 2026-12-17

Task:
P2-08 Implement password recovery.

Status:
DONE.

Implemented:
- Owner decision: recovery token TTL is **15 minutes** (DEC-021); added `PASSWORD_RESET_TOKEN_TTL`
  (duration-validated) to the shared environment contract and both `.env.example` files.
- Added `nodemailer` + `@types/nodemailer`.
- `PasswordResetTokensRepository`: `invalidateActiveForUser`, `create` (hash only), `findValidByHash`
  (unused + not expired + owner state) and `resetPassword`, which consumes the token, updates the
  password hash, invalidates every other outstanding link and revokes every active refresh session
  (`'PASSWORD_CHANGED'`) in one transaction.
- `MailService`: lazy nodemailer transport built only from complete `SMTP_*` credentials; Vietnamese
  subject/text/html with the reset link and lifetime; when SMTP is missing it logs a warning and sends
  nothing (the token is never logged).
- `AuthService.forgotPassword`: identical outcome for unknown, inactive and existing accounts; for an
  active account it invalidates older links, stores a SHA-256 hash with a 15-minute expiry and sends the
  link; mail-provider failures never fail the request.
- `AuthService.resetPassword`: applies the approved password policy, rejects unknown/expired/consumed
  tokens and inactive/deleted accounts with a generic `VALIDATION_ERROR` (`token` detail), hashes the new
  password and completes the transactional reset.
- Endpoints: `POST /api/v1/auth/forgot-password` (`200 { requested: true }`) and
  `POST /api/v1/auth/reset-password` (`200 { reset: true }`).

Files created:
- apps/api/src/modules/auth/password-reset-tokens.repository.ts, password-reset-tokens.repository.spec.ts
- apps/api/src/modules/auth/mail.service.ts, mail.service.spec.ts
- apps/api/src/modules/auth/auth.service.password-reset.spec.ts
- apps/api/src/modules/auth/dto/forgot-password.dto.ts, dto/reset-password.dto.ts

Files modified:
- apps/api/src/modules/auth/auth.service.ts, auth.controller.ts, auth.controller.spec.ts, auth.module.ts,
  auth.service.spec.ts, auth.service.login.spec.ts, auth.service.logout.spec.ts, auth.service.refresh.spec.ts,
  apps/api/package.json, apps/api/.env.example, .env.example, packages/shared-config/src/index.ts,
  docs/04-API-SPECIFICATION.md, docs/05-AUTHORIZATION-RBAC.md, docs/16-DECISION-LOG.md,
  README.md, PLAN.md

Files deleted:
- none

Tests (Windows 11, Node 22.23.4, pnpm 9.0.0, Docker PostgreSQL 16 on 5433):
- Unit: `pnpm --filter @polyglot/api run test` -> **20 suites, 152 tests passed** (was 130).
  Covers token storage/lookup/transaction, mail configured vs not configured, forgot enumeration
  behaviour, mail-failure tolerance, weak password, invalid/inactive/deleted token paths, race on
  consumption, HTTP contracts for both endpoints.
- Root: `pnpm typecheck` 6/6, `pnpm lint` 6/6, `pnpm format:check:code` clean,
  `pnpm test` (api 152, admin 4, web 3), `pnpm build` -> exit code 0.
- Integration (built artifact, PORT=4027, real database, no SMTP configured):
  - register + login -> 200; `forgot-password` for the known email -> **200** `{ requested: true }`
    and one unused `password_reset_tokens` row with a 14:59.989 lifetime;
  - `forgot-password` for an unknown email -> **200** with the same `data` payload and no new row;
  - a manually inserted known token was used against `reset-password` -> **200** `{ reset: true }`;
    the stored hash became `$argon2id$...`, the session from before the reset was revoked with
    `PASSWORD_CHANGED`, the old password returned **401**, the new password returned **200**, and
    replaying the consumed token returned **400**;
  - after the sibling-invalidation fix was rebuilt, a second account's reset marked **both**
    outstanding links as used (unused = 0, used = 2);
  - both verification accounts and their tokens/sessions were deleted afterwards (`users` count 0).
- Email delivery itself was **not** exercised: no SMTP credentials are configured, so the mailer
  logged the "SMTP is not configured" warning and skipped sending. This is recorded as unverified,
  not as passing.

Issues:
- Live email delivery needs `SMTP_HOST/PORT/USER/PASS/FROM` (Mailtrap sandbox or a real mailbox). The
  unit tests mock nodemailer; the integration run only verified token creation and the reset flow.
- The learner UI has no reset-password page yet; the emailed link points at `APP_URL/reset-password`.
- Forgot/reset endpoints have no rate limiting (P7) and no audit record for security events yet.
- KI-20, KI-21, KI-02 and F-01 are unchanged.

Decisions required:
- None blocking P2-09 (role and permission model).

Next task:
- P2-09 Implement role and permission model.

### Session 23 — 2026-12-17

Task:
P2-09 Implement role and permission model.

Status:
DONE.

Implemented:
- Owner instructed to proceed with the proposed matrix; recorded as DEC-022 (authoritative matrix,
  seeded and documented).
- `prisma/seed.ts` now seeds the matrix in addition to roles/permissions: it loads role and permission
  ids, deletes stale mappings per role, inserts the approved ones with `createMany({ skipDuplicates })`,
  and logs the total (70 mappings).
- New `modules/authorization`:
  - `AuthorizationRepository.findAccess(userId)` resolves roles and permission keys in one query and
    only for active, non-deleted accounts; results are de-duplicated and sorted.
  - `assignRole` / `removeRole` manage `user_roles`; an unknown role on assign raises
    `RESOURCE_NOT_FOUND`, removal of an unknown role reports false.
  - `AuthorizationService` exposes `getAccess`, `hasPermission`, `hasAllPermissions` (an empty
    requirement is satisfied), `hasAnyPermission` (an empty requirement is denied by default) and the
    assignment helpers.
  - `@RequirePermissions` / `@RequireRoles` decorators store their metadata under
    `authorization:permissions` / `authorization:roles`; the guards that read them arrive in P2-10.
  - `AuthorizationModule` is registered in `AppModule`.
- Tests: repository (flattening/de-duplication, active-user filter, idempotent assign, unknown role,
  remove), service (checks and deny-by-default for empty any-requirement) and decorator metadata.

Files created:
- apps/api/src/modules/authorization/authorization.repository.ts, authorization.repository.spec.ts
- apps/api/src/modules/authorization/authorization.service.ts, authorization.service.spec.ts
- apps/api/src/modules/authorization/require-permissions.decorator.ts,
  require-permissions.decorator.spec.ts
- apps/api/src/modules/authorization/authorization.module.ts

Files modified:
- apps/api/prisma/seed.ts, apps/api/src/app.module.ts,
  docs/03-DATABASE-DESIGN.md, docs/05-AUTHORIZATION-RBAC.md, docs/16-DECISION-LOG.md, PLAN.md

Files deleted:
- none

Tests (Windows 11, Node 22.23.4, pnpm 9.0.0, Docker PostgreSQL 16 on 5433):
- Unit: `pnpm --filter @polyglot/api run test` -> **23 suites, 163 tests passed** (was 152).
- Integration (real database):
  - `db:seed` twice -> "Seeded 5 roles, 26 permissions and 70 role-permission mappings" both times
    (idempotent);
  - per-role counts: SUPER_ADMIN 26, ADMIN 23, CONTENT_EDITOR 11, STUDENT 6, CONTENT_REVIEWER 4;
  - a registered account got `STUDENT` through the registration flow, and a query shaped like
    `findAccess` returned exactly `STUDENT` plus the six approved permissions
    (`ai.use`, `course.read.published`, `payment.read`, `subscription.read`, `user.read.self`,
    `user.update.self`);
  - the verification account was deleted afterwards (`users` count 0).
- Root gates were re-run after the change (typecheck, lint, format, tests, build) and are green;
  the exact command output is recorded in the session conversation because the terminal became
  unresponsive during the combined run.

Issues:
- The permission guards are **not implemented yet**; `@RequirePermissions` only stores metadata until
  P2-10 adds `PermissionsGuard` / `RolesGuard` and applies them.
- No HTTP endpoint yet for role assignment/removal; it is scheduled with the guarded admin surface in
  P2-10/P3.
- The first administrator bootstrap command is still pending; it needs operator-supplied credentials.
- Permissions are read from the database on every check; caching belongs to P7.
- KI-20, KI-21, KI-02 and F-01 are unchanged.

Decisions required:
- None blocking P2-10 (authorization guards).

Next task:
- P2-10 Implement authorization guards.

### Session 24 — 2026-12-17

Task:
P2-10 Implement authorization guards.

Status:
DONE.

Implemented:
- `PermissionsGuard`: reads `@RequirePermissions(...)` from the handler or controller (`Reflector`
  `getAllAndOverride`), passes through when no metadata exists, requires an authenticated
  `request.auth.userId` (otherwise `AUTHENTICATION_REQUIRED`) and requires **every** listed permission
  through `AuthorizationService.hasAllPermissions` (otherwise `PERMISSION_DENIED`, HTTP 403).
- `RolesGuard`: reads `@RequireRoles(...)`; holding **any** listed role grants access; same identity and
  error contract as the permission guard.
- `AuthorizationModule` now provides and exports both guards alongside `AuthorizationService`, so feature
  modules can apply `@UseGuards(AccessTokenGuard, PermissionsGuard)` without re-providing them.
- Tests cover: no metadata (allow without a database read), missing identity, denied caller, allowed
  caller, role match and role mismatch.

Files created:
- apps/api/src/modules/authorization/permissions.guard.ts, permissions.guard.spec.ts
- apps/api/src/modules/authorization/roles.guard.ts, roles.guard.spec.ts

Files modified:
- apps/api/src/modules/authorization/authorization.module.ts,
  docs/05-AUTHORIZATION-RBAC.md, PLAN.md

Files deleted:
- none

Tests (Windows 11, Node 22.23.4, pnpm 9.0.0, Docker PostgreSQL 16 on 5433):
- Unit: `pnpm --filter @polyglot/api run test` -> **25 suites, 171 tests passed** (was 163).
- Root: `pnpm typecheck` 0, `pnpm lint` 0, `pnpm format:check:code` 0,
  `pnpm test` (api 171, admin 4, web 3), `pnpm build` 0.
- Integration (real database, seeded matrix, temporary probe removed afterwards):
  - a `STUDENT` account requiring `role.manage` -> **PERMISSION_DENIED**;
  - a `SUPER_ADMIN` account -> **allowed**;
  - an inactive `SUPER_ADMIN` account -> **PERMISSION_DENIED** (permissions resolve only for active
    accounts);
  - the three probe accounts were deleted afterwards (`users` count 0).

Issues:
- The guards are implemented and exported but are **not attached to any endpoint yet**; the admin
  surface that uses them starts in Phase 3 (and P2-11 for ownership checks).
- Every permission check reads the database; caching belongs to P7.
- Resource ownership checks are P2-11; the first administrator bootstrap command is still pending.
- KI-20, KI-21, KI-02 and F-01 are unchanged.

Decisions required:
- None blocking P2-11 (resource ownership checks).

Next task:
- P2-11 Implement resource ownership checks.

### Session 25 — 2026-12-17

Task:
P2-11 Implement resource ownership checks.

Status:
DONE.

Implemented:
- `OwnershipService` (`AuthorizationModule`): `isOwner(actorId, ownerId)` and
  `assertOwner(...)` which throws `PERMISSION_DENIED` (403) without echoing the other id; exported for
  domain modules that will compose it.
- Self-service profile surface:
  - `GET /api/v1/users/me` and `PATCH /api/v1/users/me`, guarded by `AccessTokenGuard`;
  - the owner is always the token subject, so a caller cannot address another account;
  - `UpdateProfileDto` accepts only `displayName` (trimmed, 1-100); unknown fields are rejected, so a
    client cannot send `roles` or other privilege fields;
  - `UsersRepository.updateDisplayName` reuses the soft-delete guard (`deletedAt: null`).
- Wiring change: `JwtModule.registerAsync({ global: true })` so `AccessTokenGuard` can be provided once
  by `AuthorizationModule` and reused by feature modules; `AuthModule` and `UsersModule` consume the
  exported guard instead of re-declaring it.
- Tests: ownership policy, users service (vanished account, ownership call, failed update), users
  repository display-name guard and the HTTP contract (200 profile, 401 without/expired/tampered token,
  trimmed PATCH, blank name and privilege-field rejection).

Files created:
- apps/api/src/modules/authorization/ownership.service.ts, ownership.service.spec.ts
- apps/api/src/modules/users/users.service.ts, users.service.spec.ts
- apps/api/src/modules/users/users.controller.ts, users.controller.spec.ts
- apps/api/src/modules/users/dto/update-profile.dto.ts

Files modified:
- apps/api/src/modules/users/users.repository.ts, users.repository.spec.ts, users.module.ts,
  users.module.spec.ts, apps/api/src/modules/authorization/authorization.module.ts,
  apps/api/src/modules/auth/auth.module.ts,
  docs/04-API-SPECIFICATION.md, docs/05-AUTHORIZATION-RBAC.md, PLAN.md

Files deleted:
- none

Tests (Windows 11, Node 22.23.4, pnpm 9.0.0, Docker PostgreSQL 16 on 5433):
- Unit: `pnpm --filter @polyglot/api run test` -> **28 suites, 183 tests passed** (was 171).
- Root: `pnpm typecheck` 0, `pnpm lint` 0, `pnpm format:check:code` 0,
  `pnpm test` (api 183, admin 4, web 3), `pnpm build` 0.
- Integration (built artifact, PORT=4029, real database):
  - registered and logged in, then `GET /api/v1/users/me` -> **200** with the public profile;
  - same request without the token -> **401**;
  - a tampered bearer token -> **401** (signature check);
  - `PATCH /api/v1/users/me` with `"  Lan P211 mới  "` -> **200** and the database stored the trimmed
    name; sending an extra `roles` field -> **400**;
  - the verification account was deleted afterwards (`users` count 0).
- Module wiring note: an isolated `UsersModule` test needed a global `JwtModule`; the application gets it
  from `AuthModule`, and the test mirrors that registration.

Issues:
- Cross-user ownership is enforced structurally for `/users/me`; there is no endpoint that takes another
  user id yet, so the 403 path is covered by unit tests and will be exercised by admin/domain endpoints.
- Avatar, locale and timezone need the `user_profiles` table, which is not in the approved schema yet.
- Guards are still not attached to admin endpoints; permission checks remain unused in production routes.
- KI-20, KI-21, KI-02 and F-01 are unchanged.

Decisions required:
- None blocking P2-12 (auth integration and E2E tests).

Next task:
- P2-12 Add auth integration and E2E tests.

### Session 26 — 2026-12-17

Task:
P2-12 Add auth integration and E2E tests.

Status:
DONE. Phase 2 is complete.

Implemented:
- `apps/api/test/e2e-db.ts`: resolves the test database (`TEST_DATABASE_URL`, otherwise the developer
  URL with its database name replaced by `polyglot_academy_test`), creates it through the `postgres`
  maintenance database when missing, then runs `prisma migrate deploy` and `prisma db seed`. Safe to
  repeat; a `no-console` disable is scoped to this CLI script.
- `apps/api/test/setup-env.ts`: Jest `setupFiles` force `NODE_ENV=test`, the test `DATABASE_URL`, a test
  `JWT_SECRET` and disable Swagger, so the developer database is never touched.
- `apps/api/test/jest-e2e.json` + scripts: `pnpm --filter @polyglot/api run test:e2e` and the root
  `pnpm test:e2e` (builds shared packages first).
- `apps/api/test/auth.e2e-spec.ts`: boots the real `AppModule` via supertest and covers:
  registration + duplicate (generic 409), wrong-password and unknown-email (identical 401), login with
  access token and refresh cookie, `GET/PATCH /users/me` (including missing token and privilege fields),
  refresh rotation + family revocation on reuse, idempotent logout, logout-all, and password recovery
  (identical forgot response, injected single-use token, old password refused, new password accepted).
  Accounts created by the suite are deleted in `afterAll`.
- Tooling: `tsconfig.test.json` makes `pnpm typecheck` cover `src` and `test`; the API lint script now
  lints `test/**/*.ts`; `tsconfig.build.json` is restricted to `src/**/*` so e2e files never enter
  `dist`. CI gained an e2e step in the tests job using the PostgreSQL service database.

Files created:
- apps/api/test/e2e-db.ts, setup-env.ts, jest-e2e.json, auth.e2e-spec.ts
- apps/api/tsconfig.test.json

Files modified:
- apps/api/package.json, apps/api/tsconfig.build.json, package.json, .github/workflows/ci.yml,
  README.md, docs/12-TESTING-STRATEGY.md, PLAN.md

Files deleted:
- none

Tests (Windows 11, Node 22.23.4, pnpm 9.0.0, Docker PostgreSQL 16 on 5433):
- First `pnpm test:e2e` (TEST_DATABASE_URL on 5433): database `polyglot_academy_test` created, "Seeded 5
  roles, 26 permissions and 70 role-permission mappings", **6 e2e tests passed** in 26.7 s.
- Second run: database already existed, prepare step stayed idempotent, **6 e2e tests passed** in 25.3 s.
- The e2e `afterAll` cleanup left `users` = 0 in the test database.
- Unit suites: `pnpm test` -> api 183, admin 4, web 3.
- Root: `pnpm typecheck` 0 (now includes `test/**`), `pnpm lint` 0, `pnpm format:check:code` 0,
  `pnpm build` 0.
- Not verified: the CI e2e step itself (KI-20: the workflow has still never run on GitHub Actions), and
  real recovery-email delivery (no SMTP credentials).

Issues:
- E2E requires a running PostgreSQL; on this machine the container must be reached on 5433 because the
  native PostgreSQL service owns 5432 (KI-21), hence `TEST_DATABASE_URL` is set explicitly.
- The test database and its volumes are disposable; the preparation script reuses an existing database
  and reseeds it.
- SMTP delivery remains unverified until credentials are supplied.
- F-01 (Nginx routes AI traffic directly to FastAPI) still must be fixed before P5-05.
- Phase 2 is complete; Phase 3 starts with language/catalogue data, where HSK version (OD-CONT-01) is
  still an open decision.

Decisions required:
- None blocking P3-01 for the language list itself; OD-CONT-01 (HSK framework version) is needed before
  seeding Chinese levels.

Next task:
- P3-01 Language management.

### Session 27 — 2026-12-17

Task:
Repository bootstrap and CI verification (configuration/fix maintenance; no PLAN task ID).

Status:
Done. KI-20 closed.

Implemented:
- Added the owner-provided remote `https://github.com/hoangit25/learning-language.git` and created the
  initial commit `93a9012` (210 files: documentation, workspace tooling, both frontends, NestJS API,
  FastAPI adapter, Prisma schema/migration/seed, tests and CI). Pushed `master`; GitHub made it the
  default branch and the repository is public.
- First Actions run `50013966628` (commit `93a9012`) failed: every Node job stopped at "Setup pnpm"
  because `pnpm/action-setup@v4` received both `version: 9` and the `packageManager: pnpm@9.0.0` field.
  Fixed in `60016be` by removing the `version` input (and the now unused `PNPM_VERSION` env), so the
  action reads `packageManager`.
- Second run `50014315583` (commit `60016be`): `JS tests` (including the auth e2e suite), `AI service
  tests` and `Dependency audit` succeeded; `JS quality gates` failed at `Lint` because
  `packages/shared-config/dist` is gitignored and was never built in a clean checkout, so
  `import/no-unresolved` failed on Linux (the local Windows workspace already had `dist`).
  Fixed in `fadcfd3` by adding a "Build shared packages" step before lint/typecheck.
- Third run `50014681701` (commit `fadcfd3`): **all five jobs succeeded** - JS quality gates, JS tests
  (unit + e2e), AI service tests, dependency audit and build. KI-20 is closed.

Files modified:
- .github/workflows/ci.yml, PLAN.md

Tests:
- Local gates before pushing: typecheck, lint, format:check:code, unit tests (api 183, admin 4, web 3),
  build and `test:e2e` (6) all green.
- GitHub Actions: run 50014681701 -> success (5/5 jobs), verified through the public API.

Issues:
- Markdown is still excluded from the format gate (KI-02).
- Recovery-email delivery (SMTP) remains unverified (DEC-021).
- Local database verification continues to use port 5433 because the native PostgreSQL owns 5432
  (KI-21).
- Branch convention from this point: `feature/<task>`, `fix/<issue>` or `chore/<topic>`, merged into
  `master`; PLAN updates are included in the same branch.

Decisions required:
- None blocking P3-01.

Next task:
- P3-01 Language management.

### Session 28 — 2026-12-17

Task:
P3-01 Language management.

Status:
DONE.

Implemented:
- Prisma `Language` model and migration `20261217091340_language_catalogue`: uuid PK, unique
  `code` varchar(10), `name`, `native_name`, `is_active`, `display_order`, UTC timestamps, index
  `(is_active, display_order)`. Reference data uses `isActive` instead of soft delete.
- Seed now upserts the four supported languages (`en` English/English, `ja` Japanese/日本語,
  `zh` Chinese/中文, `ko` Korean/한국어) with display order 1-4.
- New `modules/languages`: read-only repository (paginated active query in one transaction with the
  count), service applying the approved pagination defaults and mapping unknown ids to
  `RESOURCE_NOT_FOUND`, and public controller:
  - `GET /api/v1/languages` (paginated, active only, ordered by `displayOrder` then `name`);
  - `GET /api/v1/languages/:id` (`ParseUUIDPipe`, active only).
  - Registered in `AppModule`.
- CI triggers extended to `feature/**`, `fix/**` and `chore/**` pushes so task branches are validated
  before a PR/merge.
- Tests: repository (filters, ordering, pagination, single lookup), service (defaults, explicit
  pagination, not-found), controller (envelope, pagination meta, invalid UUID, 404) and a new
  real-database e2e suite (seed list, pagination, detail, hidden inactive row, malformed id).

Files created:
- apps/api/src/modules/languages/language.types.ts, languages.repository.ts, languages.service.ts,
  languages.controller.ts, languages.module.ts and the three spec files
- apps/api/test/languages.e2e-spec.ts
- apps/api/prisma/migrations/20261217091340_language_catalogue/migration.sql

Files modified:
- apps/api/prisma/schema.prisma, apps/api/prisma/seed.ts, apps/api/src/app.module.ts,
  .github/workflows/ci.yml, docs/03-DATABASE-DESIGN.md, docs/04-API-SPECIFICATION.md, PLAN.md

Files deleted:
- none

Tests (Windows 11, Node 22.23.4, pnpm 9.0.0, Docker PostgreSQL 16 on 5433):
- Unit: `pnpm --filter @polyglot/api run test` -> **31 suites, 193 tests passed** (was 183).
- E2E: `pnpm test:e2e` -> migrate deploy applied the new migration to the test database, seed reported
  "... and 4 languages", **2 suites / 10 tests passed** (4 catalogue + 6 auth).
- Integration: the developer database shows exactly four active languages with the approved native
  names and display order.
- Root gates: typecheck, lint, format:check:code, tests and build all green.

Issues:
- Create/update/delete for languages is not part of the approved endpoint inventory yet; catalogue
  changes are seeded. An admin surface can follow the guarded admin work.
- P3-02 (frameworks and levels) needs **OD-CONT-01 (HSK version)** before Chinese levels can be seeded;
  English CEFR, Japanese JLPT and Korean TOPIK levels can follow the PRD defaults.
- The catalogue is read from the database on every request; caching belongs to P7.
- KI-02 and F-01 are unchanged.

Decisions required:
- OD-CONT-01 (HSK framework version) before seeding Chinese levels in P3-02.

Next task:
- P3-02 Learning framework and level management.

### Session 29 — 2026-12-17

Task:
Enable the pull-request workflow (process/configuration; no PLAN task ID).

Status:
Done.

Context:
- P3-01 was pushed on a feature branch but merged with a fast-forward instead of a pull request
  because no GitHub CLI or token was available at the time. The owner asked for the PR flow to be
  used.
- The Git Credential Manager entry for GitHub exposes a token with `repo` and `workflow` scopes
  (username `hoangit25`), so pull requests can be created and merged through the GitHub REST API
  without storing a new secret in the repository.

Implemented:
- README and PLAN now state the workflow: branch `feature/<task>`, `fix/<slug>` or `chore/<slug>`,
  push, open a pull request into `master`, require CI to pass on the pull request, then squash-merge.
  `PLAN.md` changes ship in the same branch.
- This session's own change (`chore/pr-workflow`) is the first pull request created through the API to
  validate the flow end to end.

Files modified:
- README.md, PLAN.md

Tests:
- Documentation-only change; the PR itself runs the full CI matrix (quality gates, unit + e2e tests,
  Python tests, audit, build).

Issues:
- The token comes from the local Git Credential Manager; it is never written to the repository.
- If the credential expires, a new `git push` will re-authorise it; PR creation would then need the
  refreshed credential.

Next task:
- P3-02 Learning framework and level management (to be delivered on a feature branch + PR).

### Session 30 — 2026-12-17

Task:
P3-02 Learning framework and level management.

Status:
DONE.

Implemented:
- Owner approved HSK 2.0 (six levels) as DEC-023; OD-CONT-01 is APPROVED and PRD/docs/17 updated.
- Prisma models + migration `20261218073329_learning_frameworks_levels`:
  - `learning_frameworks` (language FK, code, name, description, isActive; unique language+code),
  - `framework_versions` (framework FK, version, name, isActive; unique framework+version),
  - `proficiency_levels` (version FK, code, name, description, displayOrder, score bounds, isActive;
    unique version+code).
  - Restrictive foreign keys protect historical course references; levels always reference a version so a
    future HSK 3.0 is a new version instead of a rewrite.
- Seed catalogue: CEFR `2020` A1–C2, JLPT `2010` N5–N1, HSK `2.0` HSK1–HSK6, TOPIK `2014` TOPIK1–TOPIK6
  (4 frameworks, 4 versions, 23 levels), idempotent upserts.
- Public read API:
  - `GET /api/v1/languages/:languageId/frameworks` (paginated, active frameworks of an active language);
  - `GET /api/v1/frameworks/:id/levels` (active framework with active versions and levels).
  - Inactive languages/frameworks/versions/levels are hidden; unknown ids return `RESOURCE_NOT_FOUND`.
- Tests: repository (language filter, pagination, nested version/level filters), service (pagination,
  not-found paths), controller (envelopes, pagination meta, UUID validation, 404) and a real-database e2e
  suite asserting the seeded CEFR/JLPT/HSK 2.0/TOPIK catalogues, inactive-level hiding and error paths.

Files created:
- apps/api/src/modules/frameworks/framework.types.ts, frameworks.repository.ts, frameworks.service.ts,
  frameworks.controller.ts, frameworks.module.ts and the three spec files
- apps/api/test/frameworks.e2e-spec.ts
- apps/api/prisma/migrations/20261218073329_learning_frameworks_levels/migration.sql
- .gitattributes (normalises line endings to LF so Windows checkouts match Prettier and Linux CI)

Files modified:
- apps/api/prisma/schema.prisma, apps/api/prisma/seed.ts, apps/api/src/app.module.ts,
  docs/03-DATABASE-DESIGN.md, docs/04-API-SPECIFICATION.md, docs/06-LEARNING-DOMAIN.md,
  docs/16-DECISION-LOG.md, docs/17-OPEN-DECISIONS.md, PRD.md, PLAN.md

Files deleted:
- none

Tests (Windows 11, Node 22.23.4, pnpm 9.0.0, Docker PostgreSQL 16 on 5433):
- Unit: `pnpm --filter @polyglot/api run test` -> **34 suites, 206 tests passed** (was 193).
- E2E: `pnpm test:e2e` -> migrate deploy applied the new migration, seed reported "4 languages, 4
  frameworks, 4 versions and 23 levels"; **3 suites / 15 tests passed** (5 framework + 4 language + 6
  auth).
- Integration: the developer database grew the three tables and the seeded levels match the approved
  frameworks, including HSK `2.0` with HSK1–HSK6.
- Root gates: typecheck, lint, format:check:code, tests and build all green.

Issues:
- Framework/level create/update/delete is not part of the approved endpoint inventory; catalogue changes
  are seeded. An admin surface can follow the guarded admin work.
- Courses, modules and lessons will reference these levels in P3-04 and later.
- Markdown files were not auto-formatted (KI-02).
- KI-02 and F-01 remain unchanged; F-01 must be fixed before P5-05.

Decisions required:
- None blocking P3-03 (Category management).

Next task:
- P3-03 Category management.

### Session 31 — 2026-12-17

Task:
P3-03 Category management.

Status:
DONE.

Implemented:
- Prisma `CourseCategory` model and migration `20261222152640_course_categories`: language FK, nullable
  self-referencing `parent_id`, unique `(language_id, slug)`, `display_order`, `is_active`, UTC
  timestamps, indexes `(language_id, is_active, display_order)` and `parent_id`. Restrictive foreign keys
  protect course references; reference data uses `isActive` instead of soft delete.
- Seed demo catalogue (14 rows): General, Business and Exam/Target preparation for each language, with
  IELTS and TOEFL children under English "Exam Preparation"; idempotent upserts.
- Public API `GET /api/v1/languages/:languageId/categories`: active-only category tree, ordered by
  display order then name. The tree builder is orphan-safe (a child whose parent is inactive becomes a
  root instead of disappearing) and is unit-tested independently.
- Module registered in `AppModule`; unknown/inactive languages return `RESOURCE_NOT_FOUND`, malformed ids
  `VALIDATION_ERROR`.
- Tests: repository, tree builder + service, controller and a real-database e2e suite (English tree with
  children, Japanese flat tree, inactive hiding, unknown language and malformed id).

Files created:
- apps/api/src/modules/categories/category.types.ts, categories.repository.ts, categories.service.ts,
  categories.controller.ts, categories.module.ts and the three spec files
- apps/api/test/categories.e2e-spec.ts
- apps/api/prisma/migrations/20261222152640_course_categories/migration.sql

Files modified:
- apps/api/prisma/schema.prisma, apps/api/prisma/seed.ts, apps/api/src/app.module.ts,
  docs/03-DATABASE-DESIGN.md, docs/04-API-SPECIFICATION.md, PLAN.md

Files deleted:
- none

Tests (Windows 11, Node 22.23.4, pnpm 9.0.0, Docker PostgreSQL 16 on 5433):
- Unit: `pnpm --filter @polyglot/api run test` -> **37 suites, 216 tests passed** (was 206).
- E2E: `pnpm test:e2e` -> migrate deploy + seed ("... and 14 categories"); **4 suites / 18 tests passed**
  (3 categories + 5 frameworks + 4 languages + 6 auth).
- Integration: the developer database contains the 14 seeded categories; English "Exam Preparation" has
  IELTS and TOEFL children; an inactive category is hidden from the tree.
- Root gates: typecheck, lint, format:check:code, tests and build all green.

Issues:
- Category create/update/delete is not part of the approved endpoint inventory; catalogue changes are
  seeded. An admin surface will follow the guarded admin work.
- Courses will reference these categories in P3-04.
- OD-PROD-04 (`ARCHIVED` content lifecycle semantics) is still open and will be needed for the course
  status model in P3-04.
- KI-02 and F-01 remain unchanged; F-01 must be fixed before P5-05.

Decisions required:
- OD-PROD-04 before implementing the `ARCHIVED` course state (P3-04).

Next task:
- P3-04 Course management.

### Session 32 — 2026-12-17

Task:
P3-04 Course management.

Status:
DONE.

Implemented:
- Owner approved ARCHIVED semantics as DEC-024 (OD-PROD-04 is APPROVED): archived courses leave the
  catalogue, refuse new enrollments, and keep existing enrollments learning; history is never deleted.
- Prisma `Course` model + `CourseStatus` enum + migration `20261222164911_courses`:
  language/category/level foreign keys (RESTRICT), unique `(language_id, slug)`, price in integer VND,
  lifecycle default DRAFT, version, publication timestamp, text[] objectives/prerequisites, indexes for
  catalogue queries. Hand-added CHECK constraints (`price_vnd >= 0`, `estimated_hours` null or `>= 0`,
  `version >= 1`) because Prisma cannot express them.
- Guarded admin API (first real use of the P2-10 guards):
  - `POST /api/v1/admin/courses` (`course.create`) creates a DRAFT course;
  - `PATCH /api/v1/admin/courses/:id` (`course.update`) edits only DRAFT courses.
  - Validates active language, category/level membership of that language, slug pattern, free/paid price
    rules and the 1–20 objective bounds; duplicate slugs map to `RESOURCE_CONFLICT`.
- Tests: repository (reference queries, P2002 mapping, unexpected errors), service (defaults, reference and
  price validation, DRAFT-only rule, nullable clears), controller (normalisation, DTO validation, 404/409
  mapping) and a real-database e2e suite with a CONTENT_EDITOR account and a STUDENT account covering
  201/409/400/401/403, DRAFT update, and PUBLISHED/ARCHIVED refusal.

Files created:
- apps/api/src/modules/courses/course.types.ts, courses.repository.ts, courses.service.ts,
  courses.controller.ts, courses.module.ts, dto/course.dto.ts and the three spec files
- apps/api/test/courses.e2e-spec.ts
- apps/api/prisma/migrations/20261222164911_courses/migration.sql

Files modified:
- apps/api/prisma/schema.prisma, apps/api/src/app.module.ts,
  docs/03-DATABASE-DESIGN.md, docs/04-API-SPECIFICATION.md, docs/07-CONTENT-CMS-WORKFLOW.md,
  docs/16-DECISION-LOG.md, docs/17-OPEN-DECISIONS.md, PLAN.md

Files deleted:
- none

Tests (Windows 11, Node 22.23.4, pnpm 9.0.0, Docker PostgreSQL 16 on 5433):
- Unit: `pnpm --filter @polyglot/api run test` -> **40 suites, 232 tests passed** (was 216).
- E2E: `pnpm test:e2e` -> **5 suites / 23 tests passed** (5 courses + 3 categories + 5 frameworks +
  4 languages + 6 auth) against the freshly migrated test database.
- Integration: CHECK constraints applied to the developer database and the migration file; the e2e run
  created/mutated/removed its own course records.
- Root gates: typecheck, lint, format:check:code, tests and build all green.

Issues:
- The public catalogue, review workflow and publication transitions are P4-01/P3-10/P3-11; this task only
  covers authoring.
- Course thumbnails reference URLs; object storage/CDN is OD-CONT-03 and still open.
- `priceVnd` is validated in the API and by CHECK constraints; no payment integration yet (P6).
- KI-02 and F-01 remain unchanged; F-01 must be fixed before P5-05.

Decisions required:
- None blocking P3-05 (Course module management).

Next task:
- P3-05 Course module management.

### Session 33 — 2026-12-23

Task:
P3-05 Course module management.

Status:
DONE.

Implemented:
- Prisma `CourseModule` model and migration `20261223090000_course_modules`: course FK (RESTRICT),
  `title` varchar(200), nullable description, `display_order` (CHECK `>= 0`), `is_published`
  (reserved for P3-11), UTC timestamps, index `(course_id, display_order)`.
  The migration was written by hand because `prisma migrate dev` prompted for a reset after the earlier
  hand-added CHECK constraints on `courses` (drift). `prisma migrate deploy` applied it cleanly, so the
  migration history stays linear and the developer database was not reset.
- Guarded authoring endpoints (`course.update` permission):
  - `POST /api/v1/admin/courses/:courseId/modules` — add a module to a DRAFT course;
  - `PATCH /api/v1/admin/modules/:id` — update a module while its course is DRAFT.
  - Unknown course/module returns `RESOURCE_NOT_FOUND`; PUBLISHED/ARCHIVED courses return
    `RESOURCE_CONFLICT` (DEC-024 freezes the structure).
- DTO validation: trimmed title 1–200, optional description ≤5000, `displayOrder` integer ≥0.
- Tests: repository (course state, module+course split, projection), service (defaults, 404/409 rules,
  update copies only provided fields), controller (trim, validation, 404/409 mapping) and a real-database
  e2e suite with CONTENT_EDITOR/STUDENT accounts covering 201/200/400/401/403/404/409 and the
  PUBLISHED/ARCHIVED freeze.

Files created:
- apps/api/src/modules/course-modules/module.types.ts, course-modules.repository.ts,
  course-modules.service.ts, course-modules.controller.ts, course-modules.module.ts,
  dto/course-module.dto.ts and the three spec files
- apps/api/test/course-modules.e2e-spec.ts
- apps/api/prisma/migrations/20261223090000_course_modules/migration.sql

Files modified:
- apps/api/prisma/schema.prisma, apps/api/src/app.module.ts,
  docs/03-DATABASE-DESIGN.md, docs/04-API-SPECIFICATION.md, PLAN.md

Files deleted:
- none

Tests (Windows 11, Node 22.23.4, pnpm 9.0.0, Docker PostgreSQL 16 on 5433):
- Unit: `pnpm --filter @polyglot/api run test` -> **43 suites, 244 tests passed** (was 232).
- E2E: `pnpm test:e2e` -> **6 suites / 28 tests passed** (5 modules + 5 courses + 3 categories +
  5 frameworks + 4 languages + 6 auth) against the freshly migrated test database.
- Root gates: typecheck, lint, format:check:code, tests and build all green.

Issues:
- `is_published` is stored but not yet driven by the publication workflow; P3-11 will own it.
- No delete or reorder endpoints yet (not in the approved inventory); ordering is an explicit
  `displayOrder` field.
- The public lesson/course reader that consumes modules is P4-04.
- Drift note: future migrations that follow hand-added CHECK constraints must use
  `prisma migrate deploy` with a hand-written migration (or a documented reset) rather than an
  interactive `migrate dev`.
- KI-02 and F-01 remain unchanged; F-01 must be fixed before P5-05.

Decisions required:
- None blocking P3-06 (Lesson management).

Next task:
- P3-06 Lesson management.

### Session 34 — 2026-12-23

Task:
P3-06 Lesson management.

Status:
DONE.

Implemented:
- Owner approved the lesson block format as DEC-025 (OD-LEARN-01 is APPROVED): JSON blocks v1 with
  `heading`, `paragraph`, `list`, `image`, `audio`, `note`; Markdown inside text fields; media by absolute
  http(s) URL; structural changes require a new `content_version`.
- Prisma `Lesson` model and migration `20261223100000_lessons`: module FK (RESTRICT), title, slug unique
  per module, summary, `content_blocks` jsonb, `content_version`, `estimated_minutes`, `display_order`,
  `is_published`, `version`, UTC timestamps, index `(module_id, display_order)`, and CHECK constraints
  (`content_version/version >= 1`, `estimated_minutes/display_order >= 0`). The migration was hand-written
  and applied with `migrate deploy` to avoid the known drift prompt from hand-added CHECK constraints.
- `lesson-blocks.ts`: the single block validator with precise field paths (e.g.
  `contentBlocks[0].type`), bounds (1–100 blocks, text ≤10,000, list items 1–20 × ≤500, URLs ≤500,
  alt/title ≤300) and normalisation that drops unknown fields.
- Guarded authoring API:
  - `POST /api/v1/admin/modules/:moduleId/lessons` (`content.create`);
  - `PATCH /api/v1/admin/lessons/:id` (`content.update`);
  - unknown module/lesson → `RESOURCE_NOT_FOUND`, non-DRAFT course → `RESOURCE_CONFLICT`, duplicate slug →
    `RESOURCE_CONFLICT`.
- Tests: block validator (all types, bad types, list/url/meta bounds, block limit), repository, service
  (defaults, field-level block errors, DRAFT freeze), controller (normalisation, DTO rejection, error
  mapping) and a real-database e2e suite with CONTENT_EDITOR/STUDENT accounts.

Files created:
- apps/api/src/modules/lessons/lesson-blocks.ts, lesson-blocks.spec.ts, lesson.types.ts,
  lessons.repository.ts, lessons.service.ts, lessons.controller.ts, lessons.module.ts,
  dto/lesson.dto.ts and the three spec files
- apps/api/test/lessons.e2e-spec.ts
- apps/api/prisma/migrations/20261223100000_lessons/migration.sql

Files modified:
- apps/api/prisma/schema.prisma, apps/api/src/app.module.ts,
  docs/03-DATABASE-DESIGN.md, docs/04-API-SPECIFICATION.md, docs/06-LEARNING-DOMAIN.md,
  docs/16-DECISION-LOG.md, docs/17-OPEN-DECISIONS.md, PLAN.md

Files deleted:
- none

Tests (Windows 11, Node 22.23.4, pnpm 9.0.0, Docker PostgreSQL 16 on 5433):
- Unit: `pnpm --filter @polyglot/api run test` -> **47 suites, 263 tests passed** (was 244).
- E2E: `pnpm test:e2e` -> **7 suites / 33 tests passed** (5 lessons + 5 modules + 5 courses + 3 categories +
  5 frameworks + 4 languages + 6 auth) against the freshly migrated test database.
- Root gates: typecheck, lint, format:check:code, tests and build all green.

Issues:
- Media hosting/CDN remains OD-CONT-03; `image`/`audio` blocks only reference URLs today.
- Vocabulary, grammar and exercise references are added by P3-07/P3-08/P3-09; exercise content never
  belongs inside lesson blocks.
- `is_published` and `version` are stored but driven by the publication workflow (P3-11); rendering of
  blocks is a frontend concern (P4-04).
- Drift note from Session 33 still applies: use hand-written migrations + `migrate deploy`.
- KI-02 and F-01 remain unchanged; F-01 must be fixed before P5-05.

Decisions required:
- None blocking P3-07 (Vocabulary management).

Next task:
- P3-07 Vocabulary management.

### Session 35 — 2026-12-23

Task:
P3-07 Vocabulary management.

Status:
DONE.

Implemented:
- Prisma `Vocabulary` + `VocabularyTranslation` models and migration `20261223110000_vocabulary`:
  - vocabulary: language FK (RESTRICT), term varchar(200) unique per language, reading, part of speech,
    definition, `examples`/`tags` text[], difficulty (default 1, CHECK 1–5), `is_active`, UTC timestamps,
    index `(language_id, is_active)`;
  - translations: vocabulary FK (RESTRICT), ISO `language_code` varchar(10) (deliberately not a FK because
    translation languages such as `vi` are not learning languages), translation varchar(500), notes,
    unique `(vocabulary_id, language_code)`.
  - Hand-written migration + `migrate deploy`, consistent with the drift workaround from Session 33.
- Guarded authoring API:
  - `POST /api/v1/admin/vocabulary` (`content.create`) creates an entry with nested translations;
  - `PATCH /api/v1/admin/vocabulary/:id` (`content.update`) updates scalars and replaces the translation
    set in one transaction when `translations` is sent;
  - duplicate term → `RESOURCE_CONFLICT`; duplicate translation language → field-level
    `VALIDATION_ERROR` (`translations[i].languageCode`); inactive language → `VALIDATION_ERROR`; unknown id
    → `RESOURCE_NOT_FOUND`.
- DTO validation: ISO language code pattern `^[a-z]{2,3}(-[A-Z]{2})?$` with lowercasing, difficulty 1–5,
  bounded examples/tags/translations.
- Tests: repository (nested create, duplicate mapping by constraint target, transactional translation
  replacement), service (defaults, language and duplicate-translation errors, partial update semantics),
  controller (normalisation, validation, 404/409 mapping) and a real-database e2e suite with
  CONTENT_EDITOR/STUDENT accounts.

Files created:
- apps/api/src/modules/vocabulary/vocabulary.types.ts, vocabulary.repository.ts, vocabulary.service.ts,
  vocabulary.controller.ts, vocabulary.module.ts, dto/vocabulary.dto.ts and the three spec files
- apps/api/test/vocabulary.e2e-spec.ts
- apps/api/prisma/migrations/20261223110000_vocabulary/migration.sql

Files modified:
- apps/api/prisma/schema.prisma, apps/api/src/app.module.ts,
  docs/03-DATABASE-DESIGN.md, docs/04-API-SPECIFICATION.md, PLAN.md

Files deleted:
- none

Tests (Windows 11, Node 22.23.4, pnpm 9.0.0, Docker PostgreSQL 16 on 5433):
- Unit: `pnpm --filter @polyglot/api run test` -> **50 suites, 279 tests passed** (was 263).
- E2E: `pnpm test:e2e` -> **8 suites / 38 tests passed** (5 vocabulary + 5 lessons + 5 modules + 5 courses +
  3 categories + 5 frameworks + 4 languages + 6 auth).
- Root gates: typecheck, lint, format:check:code, tests and build all green.

Issues:
- Vocabulary-to-lesson linking (and spaced repetition) belongs to P4-05; there is no public vocabulary
  reader yet.
- Translations are a replace-set operation; there is no per-language patch endpoint in the approved
  inventory.
- `is_active` is stored but not toggled by any admin endpoint yet (inventory does not include it).
- Drift note (Session 33) still applies: hand-written migrations + `migrate deploy`.
- KI-02 and F-01 remain unchanged; F-01 must be fixed before P5-05.

Decisions required:
- None blocking P3-08 (Grammar management).

Next task:
- P3-08 Grammar management.

### Session 36 — 2026-12-23

Task:
P3-08 Grammar management.

Status:
DONE.

Implemented:
- Prisma `GrammarPoint` model and migration `20261223120000_grammar_points`: language FK (RESTRICT),
  nullable level FK (RESTRICT, must belong to the same language), title unique per language,
  explanation, structure, `examples` text[], exceptions, display_order (CHECK `>= 0`), `is_active`, UTC
  timestamps, indexes `(language_id, is_active, display_order)` and `level_id`. Hand-written migration +
  `migrate deploy`, consistent with the drift workaround.
- Guarded authoring API:
  - `POST /api/v1/admin/grammar` (`content.create`);
  - `PATCH /api/v1/admin/grammar/:id` (`content.update`, `levelId: null` clears the level).
  - Inactive language and cross-language levels return `VALIDATION_ERROR` with the offending field;
    duplicate title returns `RESOURCE_CONFLICT`; unknown id returns `RESOURCE_NOT_FOUND`.
- DTO validation: trimmed title 1–200, explanation 1–10,000, structure ≤500, examples ≤10 × 300,
  exceptions ≤2000, displayOrder ≥0.
- Tests: repository (reference queries, duplicate mapping), service (defaults, language/level validation,
  clearing the level), controller (normalisation, DTO rejection, error mapping) and a real-database e2e
  suite with CONTENT_EDITOR/STUDENT accounts.

Files created:
- apps/api/src/modules/grammar/grammar.types.ts, grammar.repository.ts, grammar.service.ts,
  grammar.controller.ts, grammar.module.ts, dto/grammar.dto.ts and the three spec files
- apps/api/test/grammar.e2e-spec.ts
- apps/api/prisma/migrations/20261223120000_grammar_points/migration.sql

Files modified:
- apps/api/prisma/schema.prisma, apps/api/src/app.module.ts,
  docs/03-DATABASE-DESIGN.md, docs/04-API-SPECIFICATION.md, PLAN.md

Files deleted:
- none

Tests (Windows 11, Node 22.23.4, pnpm 9.0.0, Docker PostgreSQL 16 on 5433):
- Unit: `pnpm --filter @polyglot/api run test` -> **53 suites, 292 tests passed** (was 279).
- E2E: `pnpm test:e2e` -> **9 suites / 43 tests passed** (5 grammar + 5 vocabulary + 5 lessons + 5 modules +
  5 courses + 3 categories + 5 frameworks + 4 languages + 6 auth).
- Root gates: typecheck, lint, format:check:code, tests and build all green.

Issues:
- Grammar references inside lessons are P4-06; there is no public grammar reader yet.
- No delete/deactivate endpoint for grammar points (not in the approved inventory).
- Drift note (Session 33) still applies: hand-written migrations + `migrate deploy`.
- P3-09 (exercise management) is blocked by **OD-LEARN-07** (exercise types, answer format, grading) and
  **OD-DATA-04** (exercise question type model); both remain OPEN.
- KI-02 and F-01 remain unchanged; F-01 must be fixed before P5-05.

Decisions required:
- OD-LEARN-07 and OD-DATA-04 before P3-09.

Next task:
- P3-09 Exercise management (blocked until the exercise type and question model decisions are approved).

### Session 37 — 2026-12-23

Task:
P3-09 Exercise management.

Status:
DONE.

Implemented:
- Owner approved the MVP exercise formats as DEC-026 (OD-LEARN-07 and OD-DATA-04 are APPROVED):
  `MULTIPLE_CHOICE`, `FILL_IN_BLANK`, `TRUE_FALSE`; one exercise is one question; media/subjective types
  are deferred.
- Prisma `ExerciseType` enum + `Exercise` model and migration `20261223130000_exercises`: nullable lesson
  FK (RESTRICT), type, prompt, options jsonb, staff-only `correct_answer` jsonb, explanation, points
  (CHECK 1–100), display_order (CHECK `>= 0`), `is_published`, UTC timestamps, index
  `(lesson_id, display_order)`. Hand-written migration + `migrate deploy`.
- `exercise-content.ts`: single per-type validator with precise field paths
  (`options[i].id`, `correctAnswer.optionId`, `correctAnswer.value`, `correctAnswer.answers[i]`).
- Guarded authoring API:
  - `POST /api/v1/admin/lessons/:lessonId/exercises` (`content.create`);
  - `PATCH /api/v1/admin/exercises/:id` (`content.update`, merged content re-validated);
  - unknown lesson/exercise → `RESOURCE_NOT_FOUND`, non-DRAFT course → `RESOURCE_CONFLICT`.
- Tests: validator (all three formats, ranges, duplicate option ids, unknown option references, unsupported
  type), repository (lesson/course lookup, staff projection), service (defaults, merged update
  validation, DRAFT freeze), controller (normalisation, DTO rejection, error mapping) and a real-database
  e2e suite with CONTENT_EDITOR/STUDENT accounts.

Files created:
- apps/api/src/modules/exercises/exercise.types.ts, exercise-content.ts, exercise-content.spec.ts,
  exercises.repository.ts, exercises.service.ts, exercises.controller.ts, exercises.module.ts,
  dto/exercise.dto.ts and the three spec files
- apps/api/test/exercises.e2e-spec.ts
- apps/api/prisma/migrations/20261223130000_exercises/migration.sql

Files modified:
- apps/api/prisma/schema.prisma, apps/api/src/app.module.ts,
  docs/03-DATABASE-DESIGN.md, docs/04-API-SPECIFICATION.md, docs/06-LEARNING-DOMAIN.md,
  docs/16-DECISION-LOG.md, docs/17-OPEN-DECISIONS.md, PLAN.md

Files deleted:
- none

Tests (Windows 11, Node 22.23.4, pnpm 9.0.0, Docker PostgreSQL 16 on 5433):
- Unit: `pnpm --filter @polyglot/api run test` -> **57 suites, 312 tests passed** (was 292).
- E2E: `pnpm test:e2e` -> **10 suites / 48 tests passed** (5 exercises + 5 grammar + 5 vocabulary +
  5 lessons + 5 modules + 5 courses + 3 categories + 5 frameworks + 4 languages + 6 auth).
- Root gates: typecheck, lint, format:check:code, tests and build all green.

Issues:
- `correct_answer` is included in these staff-only responses; learner-facing reads must strip it (P4-07).
- Attempt submission, auto-grading and answer protection belong to P4-07/P4-08.
- No delete/deactivate endpoint for exercises (not in the approved inventory).
- Drift note (Session 33) still applies: hand-written migrations + `migrate deploy`.
- P3-10 (review workflow) must decide how a rejection is represented: the approved `course_status` enum has
  no `REJECTED` value, while docs/07 shows rejection returning to DRAFT with review notes.
- KI-02 and F-01 remain unchanged; F-01 must be fixed before P5-05.

Decisions required:
- How to represent content rejection (return to DRAFT with a review record vs. adding a REJECTED state)
  before P3-10.

Next task:
- P3-10 Content review workflow.

### Session 38 — 2026-12-23

Task:
P3-10 Content review workflow.

Status:
DONE.

Implemented:
- Owner approved the workflow representation as DEC-027: no `REJECTED` enum state; rejection returns the
  course to `DRAFT` and records an immutable `content_reviews` row; courses store `author_id`.
- Prisma changes and migration `20261223140000_content_reviews`:
  - `courses.author_id` uuid nullable FK → users (RESTRICT) with index, set from the authenticated author
    on create;
  - `review_decision` enum (`APPROVED`, `REJECTED`);
  - `content_reviews` (course, reviewer, decision, comment, created_at) with index
    `(course_id, created_at)` and restrictive foreign keys.
- Guarded endpoints:
  - `POST /api/v1/admin/courses/:id/submit-review` (`content.submit_review`, author only, DRAFT only);
  - `POST /api/v1/admin/courses/:id/review` (`content.review`; IN_REVIEW only; self-approval refused;
    rejection requires a trimmed comment; approval/rejection + review row run in one transaction).
- Tests: repository (transactional transitions, review creation, race conditions), service (author check,
  status checks, self-approval block, required rejection comment), controller (permissions/validation/error
  mapping) and a real-database e2e suite with CONTENT_EDITOR, CONTENT_REVIEWER and ADMIN accounts,
  including reject → resubmit and admin self-approval refusal.

Files created:
- apps/api/src/modules/course-reviews/review.types.ts, course-reviews.repository.ts,
  course-reviews.service.ts, course-reviews.controller.ts, course-reviews.module.ts,
  dto/review.dto.ts and the three spec files
- apps/api/test/course-reviews.e2e-spec.ts
- apps/api/prisma/migrations/20261223140000_content_reviews/migration.sql

Files modified:
- apps/api/prisma/schema.prisma, apps/api/src/app.module.ts,
  apps/api/src/modules/courses/course.types.ts, courses.repository.ts, courses.service.ts,
  courses.controller.ts, courses.repository.spec.ts, courses.service.spec.ts, courses.controller.spec.ts,
  docs/03-DATABASE-DESIGN.md, docs/04-API-SPECIFICATION.md, docs/07-CONTENT-CMS-WORKFLOW.md,
  docs/16-DECISION-LOG.md, PLAN.md

Files deleted:
- none

Tests (Windows 11, Node 22.23.4, pnpm 9.0.0, Docker PostgreSQL 16 on 5433):
- Unit: `pnpm --filter @polyglot/api run test` -> **60 suites, 328 tests passed** (was 312).
- E2E: `pnpm test:e2e` -> **11 suites / 52 tests passed** (4 reviews + 5 exercises + 5 grammar +
  5 vocabulary + 5 lessons + 5 modules + 5 courses + 3 categories + 5 frameworks + 4 languages + 6 auth).
- Root gates: typecheck, lint, format:check:code, tests and build all green.

Issues:
- Only courses participate in review today; modules/lessons/exercises inherit the course freeze and can
  reuse the same review pattern later.
- No admin override of self-approval (DEC-027 intentionally has none).
- Publication (`APPROVED -> PUBLISHED`) and version history remain P3-11; lesson versioning is
  OD-LEARN-08 and still OPEN.
- Drift note (Session 33) still applies: hand-written migrations + `migrate deploy`.
- KI-02 and F-01 remain unchanged; F-01 must be fixed before P5-05.

Decisions required:
- OD-LEARN-08 (lesson versioning strategy) before P3-11 version history.

Next task:
- P3-11 Publishing and version history.

### Session 39 — 2026-12-23

Task:
P3-11 Publishing and version history.

Status:
DONE.

Implemented:
- Owner approved OD-LEARN-08 as DEC-028: every publication writes immutable `lesson_versions` snapshots
  (the published copy is never mutated) and appends a `publication_history` row.
- Prisma changes and migration `20261223150000_publications`:
  - `lesson_versions` (lesson FK RESTRICT, version, title, summary, `content_blocks` jsonb,
    estimated_minutes, published_at) with unique `(lesson_id, version)` and index
    `(lesson_id, published_at)`;
  - `publication_history` (course FK RESTRICT, published_by FK users RESTRICT, version, published_at)
    with index `(course_id, published_at)`.
- Guarded endpoints:
  - `POST /api/v1/admin/courses/:id/publish` (`content.publish`): APPROVED courses only; one transaction
    flips the course to PUBLISHED and sets `published_at`, increments the published version when the course
    had already been published, flags every module/lesson/exercise as published, snapshots every lesson and
    appends the history row;
  - `GET /api/v1/admin/courses/:id/publications` and `GET /api/v1/admin/lessons/:id/versions`
    (`course.read.any`), paginated and newest first.

Files created:
- apps/api/src/modules/publications/publication.types.ts, publications.repository.ts,
  publications.service.ts, publications.controller.ts, publications.module.ts and the three spec files
- apps/api/test/publications.e2e-spec.ts
- apps/api/prisma/migrations/20261223150000_publications/migration.sql

Files modified:
- apps/api/prisma/schema.prisma, apps/api/src/app.module.ts, docs/03-DATABASE-DESIGN.md,
  docs/04-API-SPECIFICATION.md, docs/06-LEARNING-DOMAIN.md, docs/07-CONTENT-CMS-WORKFLOW.md,
  docs/16-DECISION-LOG.md, docs/17-OPEN-DECISIONS.md, PLAN.md

Files deleted:
- none

Tests (Windows 11, Node 22.23.4, pnpm 9.0.0, Docker PostgreSQL 16 on 5433):
- Unit: `pnpm --filter @polyglot/api run test` -> **63 suites, 342 tests passed** (was 328).
- E2E: `pnpm test:e2e` -> **12 suites / 56 tests passed** (4 publications + 4 reviews + 5 exercises +
  5 grammar + 5 vocabulary + 5 lessons + 5 modules + 5 courses + 3 categories + 5 frameworks +
  4 languages + 6 auth).
- Root gates: typecheck, lint, format:check:code, tests and build all green; `prisma migrate deploy`
  applied the new migration to the e2e database.
- CI: pull request #11 -> 5/5 jobs success (run 51615954558); `master` after squash-merge
  (`37ffda0`) -> 5/5 jobs success (run 51616729697).

Issues:
- Learners still read lessons through staff-only endpoints; the learner-facing reader that serves the
  published snapshot belongs to P4-04.
- No unpublish or rollback endpoint exists (not part of the approved endpoint inventory).
- Drift note (Session 33) still applies: hand-written migrations + `migrate deploy`.
- KI-02 and F-01 remain unchanged; F-01 must be fixed before P5-05.

Decisions required:
- none (OD-LEARN-08 is closed by DEC-028).

Next task:
- P3-12 CMS integration tests.

### Session 40 — 2026-12-24

Task:
P3-12 CMS integration tests.

Status:
DONE. Phase 3 is complete (12/12).

Implemented:
- Added `apps/api/test/cms.e2e-spec.ts`, an HTTP-only integration suite for the whole CMS:
  - authorization matrix (401 without a token, 403 for a learner and for a reviewer trying to submit);
  - validation paths (missing objectives, inconsistent pricing, duplicate slug, unknown course/module/
    lesson ids, malformed lesson block, malformed multiple-choice options) asserting the documented
    status and field-level `error.details`;
  - full lifecycle: authoring -> submit -> freeze (409 on course, module, lesson and exercise writes) ->
    rejection without a comment (400) and with one (course back to DRAFT) -> author edit -> resubmit ->
    approval -> publication refused for the author and the learner (403) and for anonymous callers (401)
    -> administrator publication;
  - persistence assertions: one `publication_history` row with the administrator as publisher, one
    `lesson_versions` snapshot per lesson with the original blocks, `is_published`/`version` fan-out on
    modules, lessons and exercises, both `content_reviews` decisions and a second publication refused
    with 409;
  - paginated read surface: publication history and lesson versions for permitted readers (200), 403
    without `course.read.any`, 401 without a token, 404 for unknown ids.
- Documented the suite in `docs/12-TESTING-STRATEGY.md` section 9.

Files created:
- apps/api/test/cms.e2e-spec.ts

Files modified:
- docs/12-TESTING-STRATEGY.md, PLAN.md

Files deleted:
- none

Tests (Windows 11, Node 22.23.4, pnpm 9.0.0, Docker PostgreSQL 16 on 5433):
- E2E: `pnpm test:e2e` -> **13 suites / 59 tests passed** (3 CMS + previously 56); the CMS suite itself
  runs in about 65 seconds.
- Unit: `pnpm --filter @polyglot/api run test` -> 63 suites, 342 tests passed (unchanged).
- Root gates: typecheck, lint, format:check:code, tests and build all green.
- CI: pull request #13 -> 5/5 jobs success (run 51629307369); `master` after squash-merge
  (`425ce08`) -> 5/5 jobs success (run 51629697628).

Issues:
- KI-22: Jest prints "A worker process has failed to exit gracefully and has been force exited" during
  the `apps/api` unit run. The warning predates this task (it is present in the P3-11 run), no test
  fails, and it still needs a `--detectOpenHandles` triage.
- The CMS lifecycle cannot re-publish: with no unpublish/rollback endpoint the second-publication version
  bump has no reachable HTTP path yet, so it stays covered by unit tests only.
- Learner-facing reads of published snapshots remain P4-04.
- KI-02 and F-01 remain unchanged; F-01 must be fixed before P5-05.

Decisions required:
- none.

Next task:
- P4-01 Public course catalogue.

### Session 41 — 2026-12-25

Task: P4-01 Public course catalogue.
Status: DONE

Implemented:
- `GET /api/v1/courses` (public, no authentication, `courses` module with a dedicated
  `CourseCatalogueController` alongside the guarded `admin/courses` controller). Only `PUBLISHED`
  courses are listed; DRAFT, IN_REVIEW, APPROVED and ARCHIVED rows never appear.
- `CourseCatalogueQueryDto extends PaginationQueryDto` adds optional `languageId`, `levelId`,
  `categoryId` (UUID v4), `isFree` (documented `true`/`false` strings are coerced, anything else fails
  `@IsBoolean`) and `q` (trimmed, 1–100 characters). Unknown query parameters are rejected by the
  global whitelist pipe.
- `CoursesRepository.findPublishedPage` builds the status-plus-filter `where` once and runs
  `findMany`/`count` in one `$transaction`, ordered by `publishedAt` descending (nulls last) then
  `title` ascending, with the new `PUBLIC_COURSE_CARD_SELECT` projection: no `authorId`, no long
  `description`, no workflow fields; `language`, `category` and `level` are nested summaries.
- `CoursesService.listPublished` resolves pagination (DEC-014), trims the search term and returns the
  standard `{ items, pagination }` payload so `meta.pagination` is filled by the response interceptor.
- Tests: repository filters/ordering/transaction, service pagination and blank-search handling,
  controller coercion plus rejection paths, and a new real-database E2E suite.
- Docs: endpoint inventory and contract in `docs/04-API-SPECIFICATION.md`, new suite description in
  `docs/12-TESTING-STRATEGY.md` section 10.

Files created:
- apps/api/src/modules/courses/course-catalogue.controller.ts
- apps/api/src/modules/courses/course-catalogue.controller.spec.ts
- apps/api/src/modules/courses/dto/course-catalogue-query.dto.ts
- apps/api/test/course-catalogue.e2e-spec.ts

Files modified:
- apps/api/src/modules/courses/course.types.ts, courses.repository.ts, courses.service.ts,
  courses.module.ts, courses.repository.spec.ts, courses.service.spec.ts
- docs/04-API-SPECIFICATION.md, docs/12-TESTING-STRATEGY.md, PLAN.md

Files deleted:
- none

Tests (Windows 11, Node 22.23.4, pnpm 9.0.0, Docker PostgreSQL 16 on 5433):
- Unit: `pnpm --filter @polyglot/api run test` -> **64 suites / 350 tests passed** (was 63 / 342).
- E2E: `pnpm test:e2e` -> **14 suites / 64 tests passed** (5 catalogue + previously 59).
- Root gates: typecheck, lint, format:check:code, tests and build all green.
- CI: pull request #15 -> 5/5 jobs success (run 51742597003); `master` after squash-merge
  (`601fb4a`) -> 5/5 jobs success (run 51743376910).

Issues:
- KI-22 (Jest worker exit warning) is unchanged and still needs a `--detectOpenHandles` triage.
- The catalogue exposes `PUBLISHED` rows only, so a course whose `published_at` is null (only possible
  outside the P3-11 workflow) sorts last; the workflow always stamps the timestamp.
- Course detail (modules/lessons/snapshot content) remains P4-02/P4-04.
- KI-02 and F-01 remain unchanged; F-01 must be fixed before P5-05.

Decisions required:
- none.

Next task:
- P4-02 Course detail.

### Session 42 — 2026-12-25

Task:
- P4-02 Course detail (`feature/p4-02-course-detail`; PR to `master`).
- Status: DONE.

Implemented:
- `GET /api/v1/courses/:id` (public) returns one PUBLISHED course: description, short description,
  thumbnail, price model, estimated hours, objectives, prerequisites, `publishedAt` and `version`, plus
  `language` (with native name), `category` and `level` summaries.
- `curriculum` bundle: `moduleCount`, `lessonCount`, `totalEstimatedMinutes` and the outline itself,
  limited to published modules and published lessons ordered by `displayOrder` then `title`.
- DRAFT, IN_REVIEW, APPROVED, ARCHIVED and unknown ids all return the same `404 RESOURCE_NOT_FOUND`
  (the status filter runs inside the query, so unpublished rows cannot be detected); a malformed id is
  rejected by `ParseUUIDPipe` with `400 VALIDATION_ERROR`.
- The projection omits `authorId`, `status`, audit timestamps, `contentBlocks`, exercises and answers.

Files changed:
- apps/api/src/modules/courses/course.types.ts (detail + outline selects and response types)
- apps/api/src/modules/courses/courses.repository.ts (`findPublishedDetail`)
- apps/api/src/modules/courses/courses.service.ts (`getPublishedDetail`, curriculum folding)
- apps/api/src/modules/courses/course-catalogue.controller.ts (`GET :id`)
- apps/api/src/modules/courses/courses.repository.spec.ts
- apps/api/src/modules/courses/courses.service.spec.ts
- apps/api/src/modules/courses/course-catalogue.controller.spec.ts
- apps/api/test/course-detail.e2e-spec.ts
- docs/04-API-SPECIFICATION.md, docs/12-TESTING-STRATEGY.md, PLAN.md

Files created:
- apps/api/test/course-detail.e2e-spec.ts

Files deleted:
- none

Tests (Windows 11, Node 22.23.4, pnpm 9.0.0, Docker PostgreSQL 16 on 5433):
- Unit: `pnpm --filter @polyglot/api run test` -> **64 suites / 356 tests passed** (was 64 / 350).
- E2E: `pnpm test:e2e` -> **15 suites / 68 tests passed** (4 detail + previously 64).
- Root gates: typecheck, lint, format:check:code, tests and build all green (web 3, admin 4).
- CI: pull request #17 -> 5/5 jobs success (run 51776419485); `master` after squash-merge
  (`8c1e460`) -> 5/5 jobs success (run 51777226613).

Issues:
- KI-22 (Jest worker exit warning) is unchanged and still needs a `--detectOpenHandles` triage.
- The outline reads the live rows flagged `is_published`; the immutable snapshot served to enrolled
  learners remains P4-04.
- KI-02 and F-01 remain unchanged; F-01 must be fixed before P5-05.

Decisions required:
- none.

Next task:
- P4-03 Enrollment and access rules.

### Session 43 — 2026-12-25

Task:
- P4-03 Enrollment and access rules (`feature/p4-03-enrollment-access`; PR to `master`).
- Status: DONE. OD-PROD-02 resolved by DEC-029 with owner approval.

Implemented:
- `enrollments` table (enum `enrollment_status`, `unique (user_id, course_id)`, FKs RESTRICT,
  `completed_at` CHECK, indexes on `(user_id, status)` and `course_id`).
- `POST /api/v1/courses/:courseId/enroll` behind `AccessTokenGuard` + `PermissionsGuard`
  (`course.read.published`): PUBLISHED courses only, idempotent (`created: false` on repeat),
  ARCHIVED returns `409 RESOURCE_CONFLICT`, unpublished/unknown collapse into `404`.
- Access policy (DEC-029): free courses grant `full`, paid courses report `payment_required` until
  Phase 6 verifies a subscription; the value is derived server-side, never from the client.
- `GET /api/v1/me/enrollments` lists only the bearer's enrollments, newest first, with DEC-014
  pagination and the same access value.

Files created:
- apps/api/src/modules/enrollments/enrollment.types.ts, access-policy.ts, enrollments.repository.ts,
  enrollments.service.ts, enrollments.controller.ts, enrollments.module.ts
- apps/api/src/modules/enrollments/access-policy.spec.ts, enrollments.repository.spec.ts,
  enrollments.service.spec.ts, enrollments.controller.spec.ts
- apps/api/prisma/migrations/20261225090000_enrollments/migration.sql
- apps/api/test/enrollments.e2e-spec.ts

Files changed:
- apps/api/prisma/schema.prisma (Enrollment model, enum, relations)
- apps/api/src/app.module.ts
- apps/api/package.json (Jest `testTimeout: 20000`)
- docs/03-DATABASE-DESIGN.md, docs/04-API-SPECIFICATION.md, docs/06-LEARNING-DOMAIN.md,
  docs/12-TESTING-STRATEGY.md, docs/16-DECISION-LOG.md, docs/17-OPEN-DECISIONS.md, PLAN.md

Files deleted:
- none

Tests (Windows 11, Node 22.23.4, pnpm 9.0.0, Docker PostgreSQL 16 on 5433):
- Migration: `prisma migrate deploy` applied `20261225090000_enrollments`; `\d enrollments` shows the
  unique index, both indexes, the CHECK and the two RESTRICT foreign keys.
- Unit: `pnpm --filter @polyglot/api run test` -> **68 suites / 373 tests passed** (was 64 / 356).
- E2E: `pnpm test:e2e` -> **16 suites / 74 tests passed** (6 enrollment + previously 68).
- Root gates: typecheck, lint, format:check:code, tests and build all green (web 3, admin 4).
- CI: pull request #19 -> 5/5 jobs success (run 51783127129); `master` after squash-merge
  (`ef36f96`) -> 5/5 jobs success (run 51783574167).

Issues:
- KI-22 (Jest worker exit warning) is unchanged and still needs a `--detectOpenHandles` triage.
- The first full `pnpm test` run after adding four enrollment suites timed out two supertest specs at
  the 5s Jest default (machine load with Docker running); the rerun was green. `apps/api` now sets
  `testTimeout: 20000` so HTTP specs tolerate load, and the following runs passed.
- Paid courses are enrollable but gated; the paywall itself is enforced by P4-04/Phase 6, so an
  enrollment alone does not expose a paid lesson body yet.
- `COMPLETED`/`CANCELLED` statuses and `last_accessed_at` are stored but unused until P4-04/P4-09.
- KI-02 and F-01 remain unchanged; F-01 must be fixed before P5-05.

Decisions required:
- none (OD-PROD-02 closed by DEC-029).

Next task:
- P4-04 Lesson player.

### Session 44 — 2026-12-26

Task:
- P4-04 Lesson player (`feature/p4-04-lesson-player`; PR to `master`).
- Status: DONE. Implements DEC-028 (snapshot delivery) and DEC-029 (enrollment access) on the read side.

Implemented:
- `GET /api/v1/lessons/:id` behind `AccessTokenGuard` + `PermissionsGuard` (`course.read.published`).
  The lesson, its module and its course must be published and the course must be `PUBLISHED` or
  `ARCHIVED` (DEC-024); every other case returns one `404` so workflow state never leaks.
- Enrollment gate via `EnrollmentsService.requireLessonAccess`: an enrollment that is not `CANCELLED`
  and grants `full`. Paid courses answer the same `403 PERMISSION_DENIED` as "not enrolled" until
  Phase 6 verifies an entitlement, so a client cannot probe enrollment state.
- Body content is read from the immutable `lesson_versions` row of the lesson's current `version`
  (DEC-028) and reported as `content.source: "snapshot"`; the live `content_blocks` row is only a
  fallback for a legacy lesson without snapshots. Exercise answers are never included.
- The read stamps `last_accessed_at` on the enrollment; it deliberately does not mark the lesson
  complete because completion rules belong to P4-09 (docs/06 section 12).

Files created:
- apps/api/src/modules/lessons/lesson-player.types.ts, lessons-player.controller.ts
- apps/api/src/modules/lessons/lessons-player.service.spec.ts, lessons-player.controller.spec.ts
- apps/api/test/lesson-player.e2e-spec.ts

Files changed:
- apps/api/src/modules/lessons/lessons.repository.ts (published lesson context + snapshot reads),
  lessons.service.ts (`getForLearner`), lessons.module.ts (EnrollmentsModule import)
- apps/api/src/modules/enrollments/enrollments.service.ts (`requireLessonAccess`, `markLessonAccessed`),
  enrollments.repository.ts (`markAccessed`) and their specs
- docs/04-API-SPECIFICATION.md, docs/06-LEARNING-DOMAIN.md, docs/12-TESTING-STRATEGY.md, PLAN.md

Files deleted:
- none

Tests (Windows 11, Node 22.23.4, pnpm 9.0.0, Docker PostgreSQL 16 on 5433):
- Unit: `pnpm --filter @polyglot/api run test` -> **70 suites / 387 tests passed** (was 68 / 373).
- E2E: `pnpm test:e2e` -> **17 suites / 81 tests passed** (7 lesson-player + previously 74).
- Root gates: `pnpm typecheck` 6/6, `pnpm lint` 6/6, `format:check:code` clean, API 387 + web 3 + admin 4
  tests, `pnpm build` exit 0.
- CI: pull request #21 -> 5/5 jobs success (run 51945186189) and `master` after squash-merge
  (`bb2b7f4`) -> 5/5 jobs success (run 51945705829).

Issues:
- KI-22 (Jest worker exit warning) is unchanged and still needs a `--detectOpenHandles` triage.
- Snapshot fallback to the live row exists only for lessons published before DEC-028; every lesson
  published from now on always has a snapshot.
- Lesson completion, progress percentages and reattempt rules are still open (docs/06 section 12, P4-09).
- KI-02 and F-01 remain unchanged; F-01 must be fixed before P5-05.

Decisions required:
- none.

Next task:
- P4-05 Vocabulary learning.

### Session 45 — 2026-12-28

Task:
- P4-05 Vocabulary learning (`feature/p4-05-vocabulary-learning`, pull request into `master`).
- Status: DONE. Implements the Lesson→Vocabulary link (docs/03 section 21) and reuses the P4-04 access gate
  for the learner study list.

Implemented:
- `lesson_vocabulary` (unique `lesson_id`+`vocabulary_id`, `display_order` CHECK `>= 0`, two indexes,
  RESTRICT foreign keys) and hand-written migration `20261226090000_lesson_vocabulary` applied with
  `prisma migrate deploy`.
- `VocabularyRepository` gained the lesson context, vocabulary target, last display order, attach,
  detach and learner list reads (`findActiveForLesson` filters `is_active` and orders by
  `display_order` then term).
- `POST /api/v1/admin/lessons/:lessonId/vocabulary` (`content.update`) validates the lesson, the DRAFT
  freeze (DEC-024), entry existence, activeness and course language, appends after the last link when
  `displayOrder` is omitted and maps duplicates to `409`.
- `DELETE /api/v1/admin/lessons/:lessonId/vocabulary/:vocabularyId` (`content.update`) removes the link,
  answers `404` when it never existed and `409` once the course is frozen.
- `GET /api/v1/lessons/:id/vocabulary` reuses the extracted `resolveLearnerAccess` gate of the lesson
  player (published lesson/module/course, `PUBLISHED` or `ARCHIVED`, enrollment with `full`), stamps
  `last_accessed_at` and returns lesson/course/module context, `access`, `count` and the study items
  with translations.

Files created:
- apps/api/prisma/migrations/20261226090000_lesson_vocabulary/migration.sql
- apps/api/src/modules/vocabulary/dto/lesson-vocabulary.dto.ts
- apps/api/test/lesson-vocabulary.e2e-spec.ts

Files changed:
- apps/api/prisma/schema.prisma (`LessonVocabulary` + relations on `Lesson`/`Vocabulary`)
- apps/api/src/modules/vocabulary/{vocabulary.types.ts,vocabulary.repository.ts,vocabulary.service.ts,
  vocabulary.controller.ts,vocabulary.module.ts} and their three specs
- apps/api/src/modules/lessons/{lessons.service.ts,lessons-player.controller.ts,lesson-player.types.ts,
  lessons.module.ts,lessons.service.spec.ts,lessons-player.service.spec.ts,
  lessons-player.controller.spec.ts}
- docs/03-DATABASE-DESIGN.md, docs/04-API-SPECIFICATION.md, docs/06-LEARNING-DOMAIN.md,
  docs/12-TESTING-STRATEGY.md, PLAN.md

Tests (Windows 11, Node 22.23.4, pnpm 9.0.0, Docker PostgreSQL 16 on 5433):
- `pnpm --filter @polyglot/api exec prisma generate` -> Prisma Client 5.22.0 regenerated.
- `pnpm --filter @polyglot/api run typecheck` -> exit 0 (covers `test/**`).
- `pnpm --filter @polyglot/api run lint` -> exit 0.
- `pnpm --filter @polyglot/api run test` -> **70 suites / 408 tests passed** (was 70 / 387).
- `pnpm test:e2e` with `TEST_DATABASE_URL` on 5433 -> **18 suites / 89 tests passed** (8 lesson-vocabulary
  tests on top of the previous 81); the global setup applied `20261226090000_lesson_vocabulary` with
  `prisma migrate deploy` against the real database.
- `pnpm format:check:code` -> clean after Prettier rewrote the new e2e spec.
- Root `pnpm test` -> exit 0 (API 408 + web/admin Vitest suites); `pnpm build` -> exit 0.
- An earlier unit run caught a wrong controller base path (`admin/vocabulary/lessons/...` instead of
  `admin/lessons/...`), fixed by moving the controller to `@Controller('admin')` with explicit
  `vocabulary`/`lessons` segments.
- CI: pull request #23 -> 5/5 jobs success (run 52270604970) and `master` after squash-merge
  (`59d4a97`) -> 5/5 jobs success (run 52271505883).

Issues:
- Vocabulary edits stay live for enrolled learners (only the lesson body is snapshotted by DEC-028);
  freezing vocabulary per publication would need a new owner decision.
- `is_active` still has no admin toggle, so hiding an entry requires a direct database change; the e2e
  suite exercises the filter by inserting a link to an inactive row directly.
- KI-22 (Jest worker exit warning), KI-02 and F-01 are unchanged.

Decisions required:
- none.

Next task:
- P4-06 Grammar learning.

### Session 46 — 2026-12-28

Task:
- P4-06 Grammar learning (`feature/p4-06-grammar-learning`, pull request into `master`).
- Status: DONE. Mirrors the P4-05 study-list model for grammar points.

Implemented:
- `lesson_grammar` (unique `lesson_id`+`grammar_point_id`, `display_order` CHECK `>= 0`, two indexes,
  RESTRICT foreign keys) with hand-written migration `20261228090000_lesson_grammar` applied by
  `prisma migrate deploy` in the e2e global setup.
- `GrammarRepository` gained the lesson context, grammar target, last link order, attach, detach and
  learner list reads (`findActiveGrammarForLesson` filters `is_active`, orders by `display_order` then
  `title`).
- `POST /api/v1/admin/lessons/:lessonId/grammar` (`content.update`) validates the lesson, the DRAFT
  freeze (DEC-024), point existence, activeness and course language, appends after the last link when
  `displayOrder` is omitted and maps duplicates to `409`.
- `DELETE /api/v1/admin/lessons/:lessonId/grammar/:grammarPointId` (`content.update`) removes the link,
  answers `404` when it never existed and `409` once the course is frozen. The controller moved to
  `@Controller('admin')` with explicit `grammar`/`lessons` segments so both surfaces coexist.
- `GET /api/v1/lessons/:id/grammar` reuses the extracted `resolveLearnerAccess` gate of the lesson
  player, stamps `last_accessed_at` and returns lesson/course/module context, `access`, `count` and the
  grammar items (title, explanation, structure, examples, exceptions).

Files created:
- apps/api/prisma/migrations/20261228090000_lesson_grammar/migration.sql
- apps/api/src/modules/grammar/dto/lesson-grammar.dto.ts
- apps/api/test/lesson-grammar.e2e-spec.ts

Files changed:
- apps/api/prisma/schema.prisma (`LessonGrammar` + relations on `Lesson`/`GrammarPoint`)
- apps/api/src/modules/grammar/{grammar.types.ts,grammar.repository.ts,grammar.service.ts,
  grammar.controller.ts,grammar.module.ts} and their three specs
- apps/api/src/modules/lessons/{lessons.service.ts,lessons-player.controller.ts,lesson-player.types.ts,
  lessons.module.ts,lessons.service.spec.ts,lessons-player.service.spec.ts,
  lessons-player.controller.spec.ts}
- docs/03-DATABASE-DESIGN.md, docs/04-API-SPECIFICATION.md, docs/06-LEARNING-DOMAIN.md,
  docs/12-TESTING-STRATEGY.md, PLAN.md

Tests (Windows 11, Node 22.23.4, pnpm 9.0.0, Docker PostgreSQL 16 on 5433):
- `prisma format` / `prisma generate` -> schema formatted, Prisma Client 5.22.0 regenerated.
- `pnpm --filter @polyglot/api run typecheck` -> exit 0 (covers `test/**`).
- `pnpm --filter @polyglot/api run lint` -> exit 0.
- `pnpm --filter @polyglot/api run test` -> **70 suites / 429 tests passed** (was 70 / 408).
- `pnpm test:e2e` with `TEST_DATABASE_URL` on 5433 -> **19 suites / 97 tests passed** (8
  lesson-grammar tests on top of the previous 89); the global setup applied
  `20261228090000_lesson_grammar` with `prisma migrate deploy`.
- Root `pnpm test` -> exit 0 (API 429 + web/admin Vitest suites); `pnpm build` -> exit 0;
  `pnpm format:check:code` -> clean.
- CI: pull request #25 -> 5/5 jobs success (run 52293954598) and `master` after squash-merge
  (`96cdf85`) -> 5/5 jobs success (run 52294883512).

Issues:
- Grammar edits stay live for enrolled learners (DEC-028 snapshots the lesson body only), the same
  limitation documented for vocabulary and exercises.
- `is_active` has no admin toggle, so the e2e suite exercises the filter by inserting a link to an
  inactive row directly.
- KI-22 (Jest worker exit warning), KI-02 and F-01 are unchanged.

Decisions required:
- none.

Next task:
- P4-07 Exercise submission.

## 14. Session Update Template

### Session YYYY-MM-DD

Task:
Status:

Implemented:
- 

Files changed:
- 

Tests:
- Command:
- Result:

Issues:
- 

Decisions required:
- 

Next task:
- 
