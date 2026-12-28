# API Specification — Polyglot Academy

## 1. General Rules

Base path: /api/v1

Use HTTPS outside local development.

All request data must be validated.

All protected endpoints must authenticate and authorize server-side.

Do not expose database entities directly.

## 2. Response Convention

Status: APPROVED for the envelope shape (OD-API-01, DEC-012, 2026-12-14).

Every endpoint returns the same envelope. `meta` is always present; `data` and `error` are mutually exclusive.

Success:

```json
{
  "success": true,
  "data": {},
  "error": null,
  "meta": {
    "requestId": "01J8Z3K5V6",
    "timestamp": "2026-12-14T09:30:00.000Z",
    "version": "v1"
  }
}
```

Paginated success (`meta.pagination` is present only on collection endpoints):

```json
{
  "success": true,
  "data": [],
  "error": null,
  "meta": {
    "requestId": "01J8Z3K5V6",
    "timestamp": "2026-12-14T09:30:00.000Z",
    "version": "v1",
    "pagination": { "page": 1, "pageSize": 20, "total": 0, "totalPages": 0 }
  }
}
```

Error:

```json
{
  "success": false,
  "data": null,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "details": [{ "field": "email", "message": "Email không hợp lệ" }]
  },
  "meta": {
    "requestId": "01J8Z3K5V6",
    "timestamp": "2026-12-14T09:30:00.000Z",
    "version": "v1"
  }
}
```

Rules:

- `error.code` must come from the approved list in docs/15-ERROR-HANDLING-LOGGING.md.
- `error.message` is a user-safe message; it must not contain stack traces, SQL, provider payloads or secrets.
- `details` is `null` or a list of field-level problems.
- `data` is `null` on error and `error` is `null` on success.
- `meta.requestId` echoes the request correlation identifier used in logs.

The API keeps its own envelope and pagination types in `apps/api/src/common/`; aligning `packages/shared-types` to them
is tracked as KI-07 because the API does not import that package yet.

## 3. API Domains

### Authentication

- POST /auth/register
- POST /auth/login
- POST /auth/refresh
- POST /auth/logout
- POST /auth/logout-all
- POST /auth/forgot-password
- POST /auth/reset-password
- GET /auth/me

### Users

- GET /users/me
- PATCH /users/me
- GET /admin/users
- GET /admin/users/:id

### Languages

- GET /languages
- GET /languages/:id

### Learning Frameworks

- GET /languages/:languageId/frameworks
- GET /frameworks/:id/levels

### Courses

- GET /courses
- GET /courses/:id
- POST /admin/courses
- PATCH /admin/courses/:id

### Lessons

- GET /courses/:courseId/modules
- GET /lessons/:id
- POST /admin/lessons
- PATCH /admin/lessons/:id

### Enrollment

- POST /courses/:courseId/enroll
- GET /me/enrollments

### Learning Progress

- GET /me/progress
- POST /lessons/:lessonId/complete

### Exercises

- GET /lessons/:lessonId/exercises
- POST /exercises/:id/attempts
- GET /attempts/:id

### AI

- POST /ai/explanations
- POST /ai/practice
- POST /ai/writing-feedback
- GET /ai/usage

### Billing

- GET /plans
- POST /orders
- GET /me/subscription
- GET /me/payments

### Payment

- POST /payments/vnpay/create
- GET /payments/vnpay/return
- GET or POST /payments/vnpay/ipn according to VNPay integration requirements.

### Implemented endpoints

- `GET /health` (outside `/api/v1`, no envelope) - liveness and dependency status (P1-06).
- `POST /api/v1/auth/register` - learner registration (P2-03).
- `POST /api/v1/auth/login` - credential login and session creation (P2-04).
- `POST /api/v1/auth/refresh` - rotate the refresh session and issue a new access token (P2-06).
- `POST /api/v1/auth/logout` - revoke the presented session and clear the cookie (P2-05).
- `POST /api/v1/auth/logout-all` - revoke every session of the authenticated user (P2-05).
- `POST /api/v1/auth/forgot-password` - start password recovery (P2-08).
- `POST /api/v1/auth/reset-password` - complete password recovery with a single-use token (P2-08).
- `GET /api/v1/users/me` - read the authenticated profile (P2-11).
- `PATCH /api/v1/users/me` - update the authenticated profile (P2-11).
- `GET /api/v1/languages` - list active languages (P3-01).
- `GET /api/v1/languages/:id` - read one active language (P3-01).
- `GET /api/v1/languages/:languageId/frameworks` - list active frameworks of a language (P3-02).
- `GET /api/v1/frameworks/:id/levels` - read a framework with versions and levels (P3-02).
- `GET /api/v1/languages/:languageId/categories` - read the active category tree of a language (P3-03).
- `POST /api/v1/admin/courses` - create a DRAFT course (P3-04).
- `PATCH /api/v1/admin/courses/:id` - update a DRAFT course (P3-04).
- `POST /api/v1/admin/courses/:courseId/modules` - add a module to a DRAFT course (P3-05).
- `PATCH /api/v1/admin/modules/:id` - update a module of a DRAFT course (P3-05).
- `POST /api/v1/admin/modules/:moduleId/lessons` - add a lesson to a DRAFT course module (P3-06).
- `PATCH /api/v1/admin/lessons/:id` - update a lesson of a DRAFT course (P3-06).
- `POST /api/v1/admin/vocabulary` - create a vocabulary entry with translations (P3-07).
- `PATCH /api/v1/admin/vocabulary/:id` - update a vocabulary entry; translations are replaced when sent (P3-07).
- `POST /api/v1/admin/grammar` - create a grammar point (P3-08).
- `PATCH /api/v1/admin/grammar/:id` - update a grammar point (P3-08).
- `POST /api/v1/admin/lessons/:lessonId/exercises` - add an exercise to a DRAFT course lesson (P3-09).
- `PATCH /api/v1/admin/exercises/:id` - update an exercise of a DRAFT course (P3-09).
- `POST /api/v1/admin/courses/:id/submit-review` - submit a DRAFT course for review, author only (P3-10).
- `POST /api/v1/admin/courses/:id/review` - approve or reject a course under review (P3-10).
- `POST /api/v1/admin/courses/:id/publish` - publish an APPROVED course and snapshot lesson versions (P3-11).
- `GET /api/v1/admin/courses/:id/publications` - paginated publication history of a course (P3-11).
- `GET /api/v1/admin/lessons/:id/versions` - paginated immutable lesson snapshots (P3-11).
- `GET /api/v1/courses` - published course catalogue with filters and pagination (P4-01).
- `GET /api/v1/courses/:id` - read one published course with its curriculum outline (P4-02).
- `POST /api/v1/courses/:courseId/enroll` - enroll the caller in a published course, idempotently (P4-03).
- `GET /api/v1/me/enrollments` - list the caller's enrollments with the access they grant (P4-03).
- `GET /api/v1/lessons/:id` - read a published lesson from its immutable snapshot for an enrolled learner (P4-04).
- `GET /api/v1/lessons/:id/vocabulary` - read the vocabulary study list of a published lesson (P4-05).
- `POST /api/v1/admin/lessons/:lessonId/vocabulary` - attach a vocabulary entry to a DRAFT course lesson (P4-05).
- `DELETE /api/v1/admin/lessons/:lessonId/vocabulary/:vocabularyId` - detach a vocabulary entry from a DRAFT course lesson (P4-05).
- `GET /api/v1/lessons/:id/grammar` - read the grammar study list of a published lesson (P4-06).
- `POST /api/v1/admin/lessons/:lessonId/grammar` - attach a grammar point to a DRAFT course lesson (P4-06).
- `DELETE /api/v1/admin/lessons/:lessonId/grammar/:grammarPointId` - detach a grammar point from a DRAFT course lesson (P4-06).

#### POST /api/v1/auth/register

Public endpoint. Creates a learner account and assigns the `STUDENT` role in the same transaction.

Request:

```json
{ "email": "lan@example.com", "password": "mật khẩu rất dài", "displayName": "Lan" }
```

Rules (DEC-019, DEC-020):

- `email` is trimmed, lowercased and unique; uniqueness includes soft-deleted accounts.
- `password` is 12-128 Unicode code points and must not be in the common-password deny list.
- `displayName` is trimmed and 1-100 characters.
- Unknown properties are rejected.

Responses:

- `201` with `data.user` = `{ id, email, displayName, isActive, lastLoginAt, createdAt, updatedAt }`; no credential
  field is ever returned.
- `400 VALIDATION_ERROR` with `details[]` field entries.
- `409 RESOURCE_CONFLICT` with a generic message; the API never confirms whether an email exists.

#### POST /api/v1/auth/login

Public endpoint. Verifies the Argon2id hash and starts a session (DEC-018).

Request:

```json
{ "email": "lan@example.com", "password": "mật khẩu rất dài" }
```

Behaviour:

- Every failure (unknown email, wrong password, inactive or soft-deleted account) returns the same
  `401 INVALID_CREDENTIALS` with one generic message. An unknown email is still verified against a dummy Argon2id hash,
  so response time does not reveal account existence.
- Success returns `200` with `data.user`, `data.accessToken` (JWT with `iss`/`aud` from `CONSTANTS`, 15-minute lifetime)
  and `data.expiresIn` in seconds.
- The refresh token is delivered only as an httpOnly, SameSite=Lax cookie scoped to `/api/v1/auth` (Secure in
  production) with a 7-day lifetime; only its SHA-256 hash is stored.
- `last_login_at` is updated and the session row records `user_agent` and `ip_address`.
- No credential field is ever returned in the response body.
- A new login starts a new session family; when a user already has five active families the oldest one is revoked
  (`revoked_reason = 'SESSION_LIMIT'`).

#### POST /api/v1/auth/refresh

Public endpoint; the refresh cookie identifies the session. POST-only.

Behaviour:

- Verifies the stored SHA-256 hash, the expiry, the account state and that the session is not revoked. Every failure is
  `401 SESSION_EXPIRED` and clears the cookie.
- Rotation: the presented token is revoked (`revoked_reason = 'ROTATED'`) and its successor is created in the same
  `family_id` with `parent_token_id` pointing at the consumed token. The two writes run in one transaction, so two
  concurrent requests cannot both succeed.
- Reuse detection: presenting an already revoked token revokes every still-active token of its family
  (`revoked_reason = 'REUSE_DETECTED'`) before returning `401 SESSION_EXPIRED`. An expired token is refused without
  family revocation.
- Returns `200 { accessToken, expiresIn }` and replaces the refresh cookie with the new token; the refresh token never
  appears in the response body.
- The successor gets a fresh `JWT_REFRESH_TOKEN_TTL` (7 days) lifetime.

#### POST /api/v1/auth/logout

Public endpoint; the refresh cookie identifies the session.

- Revokes the matching `refresh_tokens` row (`revoked_reason = 'LOGOUT'`) and clears the cookie.
- Idempotent: a missing cookie, an unknown token or an already revoked token returns `200 { "revoked": false }` without
  an error.
- Always returns `200` with `data.revoked`.

#### POST /api/v1/auth/logout-all

Requires `Authorization: Bearer <access token>`; a missing or invalid token is `401 AUTHENTICATION_REQUIRED`, an expired
one is `401 SESSION_EXPIRED`.

- Revokes every active session of the caller (`revoked_reason = 'LOGOUT_ALL'`), clears the refresh cookie and returns
  `200 { "revoked": <count> }`.
- Already issued access tokens stay valid until they expire (15 minutes); only refresh sessions are revoked, which is
  the approved stateless-JWT trade-off in DEC-018.

#### POST /api/v1/auth/forgot-password

Public endpoint.

- Request `{ "email": "..." }`; the response is always `200 { "requested": true }`, whether the email exists, is
  inactive or is unknown (anti-enumeration).
- For an active account one single-use token is created (only its SHA-256 hash is stored, lifetime
  `PASSWORD_RESET_TOKEN_TTL` = 15 minutes) and previous unused links are invalidated.
- The reset link is emailed through the server-side `SMTP_*` configuration. When SMTP is not configured the token is
  still created but no email is sent and a warning is logged (no token in logs).

#### POST /api/v1/auth/reset-password

Public endpoint.

- Request `{ "token": "...", "password": "..." }`; the password must satisfy the approved policy (DEC-020) or the
  response is `400 VALIDATION_ERROR` with a `password` detail.
- An unknown, expired or already used token returns `400 VALIDATION_ERROR` with a `token` detail; no information about
  the account is revealed.
- Success stores the Argon2id hash, marks the token (and every other outstanding link of the user) used, revokes every
  refresh session with `PASSWORD_CHANGED` and returns `200 { "reset": true }`.

#### GET /api/v1/users/me

Requires `Authorization: Bearer <access token>` (`AUTHENTICATION_REQUIRED` when missing/invalid, `SESSION_EXPIRED` when
expired or the account is gone). Returns `200` with the public projection: `id`, `email`, `displayName`, `isActive`,
`lastLoginAt`, `createdAt`, `updatedAt`. No credential field is ever returned.

#### PATCH /api/v1/users/me

Requires the access token. Body `{ "displayName": "..." }`; the name is trimmed, 1-100 characters, and unknown
properties are rejected with `VALIDATION_ERROR` (a client cannot send `roles` or other privilege fields). Returns the
updated public projection. Ownership is structural: the token subject is the only account that can be read or changed
here.

#### GET /api/v1/languages

Public, paginated (`page`, `pageSize` per DEC-014). Only active languages are returned, ordered by `displayOrder` then
`name`. `data` is the language list and `meta.pagination` carries `page`, `pageSize`, `total` and `totalPages`.

Language shape: `{ id, code, name, nativeName, displayOrder, isActive }`.

#### GET /api/v1/languages/:id

Public. `id` must be a UUID (`VALIDATION_ERROR` for anything else). Only active rows are visible; an unknown or inactive
id returns `RESOURCE_NOT_FOUND`.

#### GET /api/v1/languages/:languageId/frameworks

Public, paginated (`page`, `pageSize`). Returns the active frameworks of an active language, ordered by framework code.
Framework shape: `{ id, code, name, description, isActive }`. An unknown or inactive language returns
`RESOURCE_NOT_FOUND`.

#### GET /api/v1/frameworks/:id/levels

Public single resource. Returns the active framework with its active versions (ordered by `version`) and the active
levels of each version (ordered by `displayOrder`):

```json
{
  "id": "...",
  "code": "CEFR",
  "name": "Common European Framework of Reference",
  "description": "CEFR proficiency levels A1 to C2.",
  "isActive": true,
  "versions": [
    {
      "id": "...",
      "version": "2020",
      "name": "CEFR Companion Volume (2020)",
      "levels": [
        {
          "id": "...",
          "code": "A1",
          "name": "A1",
          "displayOrder": 1,
          "minScore": null,
          "maxScore": null,
          "isActive": true
        }
      ]
    }
  ]
}
```

Unknown or inactive frameworks return `RESOURCE_NOT_FOUND`; a malformed id is `VALIDATION_ERROR`.

#### GET /api/v1/languages/:languageId/categories

Public, bounded reference data (not paginated, like the framework-level read). Returns the active category tree of an
active language, ordered by `displayOrder` then `name`; children are nested:

```json
[
  {
    "id": "...",
    "parentId": null,
    "name": "Exam Preparation",
    "slug": "exam-preparation",
    "description": null,
    "displayOrder": 3,
    "isActive": true,
    "children": [
      {
        "id": "...",
        "parentId": "...",
        "name": "IELTS",
        "slug": "ielts",
        "description": null,
        "displayOrder": 1,
        "isActive": true,
        "children": []
      }
    ]
  }
]
```

Inactive categories are omitted. A child whose parent is inactive appears as a root so it is never lost. An unknown or
inactive language returns `RESOURCE_NOT_FOUND`; a malformed id is `VALIDATION_ERROR`.

#### GET /api/v1/courses

Public; no authentication. Lists **PUBLISHED** courses only: `DRAFT`, `IN_REVIEW`, `APPROVED` and `ARCHIVED` rows never
appear (DEC-024).

Query parameters: `page`/`pageSize` (DEC-014) plus optional `languageId`, `levelId`, `categoryId` (UUID v4), `isFree`
(`true`/`false`) and `q` (1–100 characters after trimming, case-insensitive title match).

Ordering is `publishedAt` descending with `title` ascending as the tie-breaker. Items are catalogue cards: the long
`description`, `authorId` and workflow fields are excluded, and the full detail belongs to P4-02.

```json
{
  "id": "...",
  "title": "English essentials",
  "slug": "english-essentials",
  "shortDescription": null,
  "thumbnailUrl": null,
  "isFree": true,
  "priceVnd": 0,
  "estimatedHours": 12,
  "publishedAt": "2026-12-20T09:00:00.000Z",
  "version": 1,
  "language": { "id": "...", "code": "en", "name": "English" },
  "category": null,
  "level": { "id": "...", "code": "A1", "name": "Beginner" }
}
```

Invalid ids, a non-boolean `isFree`, unknown query parameters and out-of-range pagination return `400 VALIDATION_ERROR`
with `details[]`.

#### GET /api/v1/courses/:id

Public; no authentication. Returns the detail of one **PUBLISHED** course. `DRAFT`, `IN_REVIEW`, `APPROVED`, `ARCHIVED`
and unknown ids all return `404 RESOURCE_NOT_FOUND` so the endpoint never confirms that an unpublished course exists; a
malformed id returns `400 VALIDATION_ERROR`.

The payload extends the catalogue card with `description`, `learningObjectives`, `prerequisites` and a `curriculum`
outline:

```json
{
  "id": "...",
  "title": "English essentials",
  "slug": "english-essentials",
  "description": "Full description",
  "shortDescription": null,
  "thumbnailUrl": null,
  "isFree": true,
  "priceVnd": 0,
  "estimatedHours": 12,
  "learningObjectives": ["Objective one"],
  "prerequisites": [],
  "publishedAt": "2026-12-20T09:00:00.000Z",
  "version": 2,
  "language": { "id": "...", "code": "en", "name": "English", "nativeName": "English" },
  "category": null,
  "level": { "id": "...", "code": "A1", "name": "Beginner" },
  "curriculum": {
    "moduleCount": 1,
    "lessonCount": 2,
    "totalEstimatedMinutes": 30,
    "modules": [
      {
        "id": "...",
        "title": "Module one",
        "description": "First module",
        "displayOrder": 1,
        "lessons": [
          {
            "id": "...",
            "title": "Lesson one",
            "slug": "lesson-one",
            "summary": "First lesson",
            "estimatedMinutes": 10,
            "displayOrder": 1,
            "version": 1
          }
        ]
      }
    ]
  }
}
```

Only published modules and published lessons appear in the outline, ordered by `displayOrder` then `title`. `authorId`,
`status` and audit timestamps never leave the server; lesson bodies (`contentBlocks`) are served only by the
enrollment-gated player (P4-04) and exercise answers only by the submission flow (P4-07).

#### POST /api/v1/courses/:courseId/enroll

Requires `Authorization: Bearer <access token>` and `course.read.published` (every role holds it). Enrolls the bearer in
a PUBLISHED course (DEC-029, OD-PROD-02).

Responses: `201` with the created enrollment, or `201` with `created: false` when the learner was already enrolled
(idempotent). The body reports the access the enrollment currently grants:

```json
{
  "enrollment": {
    "id": "...",
    "status": "ACTIVE",
    "enrolledAt": "2026-12-25T09:00:00.000Z",
    "lastAccessedAt": null,
    "completedAt": null,
    "course": {
      "id": "...",
      "title": "English essentials",
      "slug": "english-essentials",
      "thumbnailUrl": null,
      "isFree": false,
      "priceVnd": 399000,
      "estimatedHours": 12,
      "language": { "id": "...", "code": "en", "name": "English" },
      "level": null
    }
  },
  "access": "payment_required",
  "created": true
}
```

`access` is `full` for free courses and `payment_required` for paid courses until Phase 6 verifies a subscription; the
client cannot upgrade it.

Errors: `400 VALIDATION_ERROR` for a malformed id, `401 AUTHENTICATION_REQUIRED`, `404 RESOURCE_NOT_FOUND` for
unpublished or unknown courses, `409 RESOURCE_CONFLICT` for an ARCHIVED course (DEC-024).

#### GET /api/v1/me/enrollments

Requires `Authorization: Bearer <access token>` and `course.read.published`. Returns the bearer's enrollments, newest
first, paginated by DEC-014; each item is the enrollment record plus the same `access` value. The identity always comes
from the access token, so one learner can never read another learner's list.

#### GET /api/v1/lessons/:id

Requires `Authorization: Bearer <access token>` and `course.read.published`. Returns one published lesson body to a
learner who holds an enrollment that grants `full` access (DEC-029).

Access rules, resolved on the server:

- The lesson, its module and its course must all be published; the course must be `PUBLISHED` or `ARCHIVED` (DEC-024, an
  archived course keeps serving learners who already enrolled). Unpublished lessons, lessons inside unpublished modules,
  lessons of DRAFT/IN_REVIEW/APPROVED courses and unknown ids all collapse into the same `404 RESOURCE_NOT_FOUND`.
- The caller needs an enrollment in the course that is not `CANCELLED`; paid courses stay locked with
  `403 PERMISSION_DENIED` until Phase 6 verifies a subscription or payment. Both refusals share the same error code so a
  client cannot probe enrollment state through error shapes.
- Content is served from the immutable `lesson_versions` row matching `lesson.version` (DEC-028), so editing a published
  lesson never changes what an enrolled learner reads. The `content.source` field is `snapshot`; it only reports `live`
  for a legacy lesson that has no snapshot row yet.
- Reading a lesson stamps `last_accessed_at` on the caller's enrollment.

Response:

```json
{
  "lesson": {
    "id": "...",
    "title": "Greetings",
    "slug": "greetings",
    "summary": "Say hello",
    "estimatedMinutes": 12,
    "displayOrder": 1,
    "contentVersion": 1,
    "version": 2
  },
  "content": {
    "version": 2,
    "source": "snapshot",
    "publishedAt": "2026-12-24T09:00:00.000Z",
    "blocks": [{ "type": "paragraph", "text": "Hello!" }]
  },
  "course": {
    "id": "...",
    "title": "English essentials",
    "slug": "english-essentials",
    "isFree": true,
    "status": "PUBLISHED",
    "language": { "id": "...", "code": "en", "name": "English" }
  },
  "module": { "id": "...", "title": "Basics" },
  "access": "full"
}
```

Exercise answers are never part of the payload; they belong to the submission flow (P4-07).

Errors: `400 VALIDATION_ERROR` for a malformed id, `401 AUTHENTICATION_REQUIRED`, `403 PERMISSION_DENIED` when the caller
is not enrolled or the course is paid, `404 RESOURCE_NOT_FOUND` for unpublished or unknown lessons.

#### GET /api/v1/lessons/:id/vocabulary

Requires `Authorization: Bearer <access token>` and `course.read.published`. Returns the vocabulary study list of a
published lesson (P4-05) to a learner who holds an enrollment that grants `full` access.

Access rules are identical to the lesson body: the lesson, its module and its course must be published (course
`PUBLISHED` or `ARCHIVED`), unpublished or unknown lessons collapse into one `404`, and a missing enrollment or a paid
course answers `403 PERMISSION_DENIED`. The read also stamps `last_accessed_at` on the enrollment.

Content rules:

- Only active vocabulary entries are listed (`vocabulary.is_active = true`); an entry the reviewer deactivated simply
  disappears from the list.
- Ordering is the lesson order (`display_order`) then the term.
- Each item carries the study fields (term, reading, part of speech, definition, examples, difficulty, tags) plus every
  translation; translations never include authoring metadata.
- Vocabulary is read live, exactly like exercises: DEC-028 snapshots the lesson body only, so editing an entry updates
  the study list for enrolled learners who already started the lesson.

Response:

```json
{
  "lesson": { "id": "...", "title": "Greetings", "slug": "greetings", "version": 2 },
  "course": {
    "id": "...",
    "title": "English essentials",
    "slug": "english-essentials",
    "status": "PUBLISHED",
    "language": { "id": "...", "code": "en", "name": "English" }
  },
  "module": { "id": "...", "title": "Basics" },
  "access": "full",
  "count": 1,
  "items": [
    {
      "displayOrder": 0,
      "id": "...",
      "term": "hello",
      "reading": "həˈləʊ",
      "partOfSpeech": "interjection",
      "definition": "A greeting",
      "examples": ["Hello there!"],
      "difficulty": 1,
      "tags": ["greeting"],
      "translations": [{ "languageCode": "vi", "translation": "xin chào", "notes": null }]
    }
  ]
}
```

Errors: `400 VALIDATION_ERROR` for a malformed id, `401 AUTHENTICATION_REQUIRED`, `403 PERMISSION_DENIED` when the caller
is not enrolled or the course is paid, `404 RESOURCE_NOT_FOUND` for unpublished or unknown lessons.

#### POST /api/v1/admin/lessons/:lessonId/vocabulary

Requires `Authorization: Bearer <access token>` and the `content.update` permission (`CONTENT_EDITOR`, `ADMIN`,
`SUPER_ADMIN`). Attaches an existing vocabulary entry to a lesson of a **DRAFT** course.

Body: `vocabularyId` and optional `displayOrder` (integer `>= 0`). When `displayOrder` is omitted the entry is appended
after the lesson's last link.

Rules: the lesson must exist; the parent course must be `DRAFT` (any other status returns `409`, DEC-024); the entry must
exist, be active and belong to the language of the course. A repeated pair returns `409 RESOURCE_CONFLICT`.

Errors: `400 VALIDATION_ERROR` with `details[]`, `401 AUTHENTICATION_REQUIRED`, `403 PERMISSION_DENIED`,
`404 RESOURCE_NOT_FOUND` for unknown lessons or entries, `409 RESOURCE_CONFLICT` for a duplicate link or a frozen course.
Success is `201` with the link record (`id`, `lessonId`, `vocabularyId`, `displayOrder`, `createdAt`, `vocabulary`).

#### DELETE /api/v1/admin/lessons/:lessonId/vocabulary/:vocabularyId

Requires the `content.update` permission. Removes the link from a **DRAFT** course lesson; other statuses return `409`
(DEC-024). Detaching a pair that was never linked returns `404 RESOURCE_NOT_FOUND`. Success is `200` with
`{ "removed": true }`.

#### GET /api/v1/lessons/:id/grammar

Requires `Authorization: Bearer <access token>` and `course.read.published`. Returns the grammar study list of a
published lesson (P4-06) to a learner who holds an enrollment that grants `full` access.

Access rules are identical to the lesson body and the vocabulary list: the lesson, its module and its course must be
published (course `PUBLISHED` or `ARCHIVED`), unpublished or unknown lessons collapse into one `404`, and a missing
enrollment or a paid course answers `403 PERMISSION_DENIED`. The read stamps `last_accessed_at`.

Content rules: only active grammar points are listed, ordering is the lesson order (`display_order`) then the title, each
item carries `title`, `explanation`, `structure`, `examples` and `exceptions`, and the rows are live (like exercises and
vocabulary) because DEC-028 snapshots the lesson body only.

Response:

```json
{
  "lesson": { "id": "...", "title": "Greetings", "slug": "greetings", "version": 1 },
  "course": {
    "id": "...",
    "title": "English essentials",
    "slug": "english-essentials",
    "status": "PUBLISHED",
    "language": { "id": "...", "code": "en", "name": "English" }
  },
  "module": { "id": "...", "title": "Basics" },
  "access": "full",
  "count": 1,
  "items": [
    {
      "displayOrder": 0,
      "id": "...",
      "title": "Present simple",
      "explanation": "Thì hiện tại đơn diễn tả thói quen",
      "structure": "S + V(s/es)",
      "examples": ["She works every day"],
      "exceptions": null
    }
  ]
}
```

Errors: `400 VALIDATION_ERROR` for a malformed id, `401 AUTHENTICATION_REQUIRED`, `403 PERMISSION_DENIED` when the caller
is not enrolled or the course is paid, `404 RESOURCE_NOT_FOUND` for unpublished or unknown lessons.

#### POST /api/v1/admin/lessons/:lessonId/grammar

Requires `Authorization: Bearer <access token>` and the `content.update` permission. Attaches an existing grammar point to
a lesson of a **DRAFT** course.

Body: `grammarPointId` and optional `displayOrder` (integer `>= 0`); when omitted the point is appended after the lesson's
last grammar link.

Rules: the lesson must exist; the parent course must be `DRAFT` (any other status returns `409`, DEC-024); the point must
exist, be active and belong to the language of the course. A repeated pair returns `409 RESOURCE_CONFLICT`.

Errors: `400 VALIDATION_ERROR` with `details[]`, `401 AUTHENTICATION_REQUIRED`, `403 PERMISSION_DENIED`,
`404 RESOURCE_NOT_FOUND` for unknown lessons or points, `409 RESOURCE_CONFLICT` for a duplicate link or a frozen course.
Success is `201` with the link record (`id`, `lessonId`, `grammarPointId`, `displayOrder`, `createdAt`, `grammarPoint`).

#### DELETE /api/v1/admin/lessons/:lessonId/grammar/:grammarPointId

Requires the `content.update` permission. Removes the link from a **DRAFT** course lesson; other statuses return `409`
(DEC-024). Detaching a pair that was never linked returns `404 RESOURCE_NOT_FOUND`. Success is `200` with
`{ "removed": true }`.

#### POST /api/v1/admin/courses

Requires `Authorization: Bearer <access token>` and the `course.create` permission (`CONTENT_EDITOR`, `ADMIN`,
`SUPER_ADMIN`). Creates a **DRAFT** course.

Body: `languageId`, optional `categoryId`/`levelId`, `title`, `slug` (lowercase words joined by hyphens), `description`,
optional `shortDescription`/`thumbnailUrl`/`estimatedHours`, `isFree`, optional `priceVnd`, and 1–20
`learningObjectives` (optional `prerequisites`).

Rules: the language must be active; category and level must belong to that language; free courses require `priceVnd = 0`
and paid courses require `priceVnd > 0`; the slug is unique per language.

Errors: `400 VALIDATION_ERROR` with `details[]`, `401 AUTHENTICATION_REQUIRED`, `403 PERMISSION_DENIED`,
`409 RESOURCE_CONFLICT` for a duplicate slug. Success is `201` with the course record.

#### PATCH /api/v1/admin/courses/:id

Requires the `course.update` permission. Only `DRAFT` courses can be edited; any other status returns
`409 RESOURCE_CONFLICT` (review/publication transitions belong to P3-10/P3-11). Editable fields are the same as creation
except `languageId` and `status`; sending `categoryId: null` or `levelId: null` clears the reference. An unknown id
returns `RESOURCE_NOT_FOUND`.

#### POST /api/v1/admin/courses/:courseId/modules

Requires `course.update`. Adds a module (`title` 1–200, optional `description` ≤5000 and `displayOrder` ≥0) to a
**DRAFT** course. An unknown course is `RESOURCE_NOT_FOUND`; a non-DRAFT course is `RESOURCE_CONFLICT`. Returns `201`
with the module record (`isPublished` starts as `false`).

#### PATCH /api/v1/admin/modules/:id

Requires `course.update`. Updates `title`, `description` and/or `displayOrder` while the parent course is `DRAFT`;
published or archived courses return `RESOURCE_CONFLICT` (DEC-024). An unknown module returns `RESOURCE_NOT_FOUND`.

#### POST /api/v1/admin/modules/:moduleId/lessons

Requires the `content.create` permission. Adds a lesson to a module of a **DRAFT** course.

Body: `title` (1–200), `slug` (lowercase words joined by hyphens, unique per module), optional `summary` (≤500),
`contentBlocks` (approved v1 blocks, DEC-025), optional `estimatedMinutes` (≥0) and `displayOrder` (≥0).

Block violations return `400 VALIDATION_ERROR` with paths such as `contentBlocks[0].type`; an unknown module is
`RESOURCE_NOT_FOUND`, a non-DRAFT course is `RESOURCE_CONFLICT`, a duplicate slug is `RESOURCE_CONFLICT`. Success is
`201` with the lesson record (`contentVersion` starts at `1`).

#### PATCH /api/v1/admin/lessons/:id

Requires the `content.update` permission. Updates metadata and/or `contentBlocks` while the parent course is `DRAFT`;
published or archived courses return `RESOURCE_CONFLICT`. An unknown lesson returns `RESOURCE_NOT_FOUND`.

#### POST /api/v1/admin/vocabulary

Requires `content.create`. Body: `languageId`, `term`, optional `reading`/`partOfSpeech`, `definition`, optional
`examples` (≤10), `difficulty` (1–5, default 1), `tags` (≤10) and optional `translations` (≤10 entries of
`{ languageCode, translation, notes? }`).

Rules: the language must be active; a term is unique per language (`RESOURCE_CONFLICT` otherwise); each translation
language may appear once (`VALIDATION_ERROR` with `translations[i].languageCode`); ISO codes match
`^[a-z]{2,3}(-[A-Z]{2})?$`. Success is `201` with the entry and its translations ordered by code.

#### PATCH /api/v1/admin/vocabulary/:id

Requires `content.update`. Updates editable fields (`term`, `reading`, `partOfSpeech`, `definition`, `examples`,
`difficulty`, `tags`). Sending `translations` replaces the whole translation set in one transaction; omitting it keeps
the current translations. Unknown ids return `RESOURCE_NOT_FOUND`.

#### POST /api/v1/admin/grammar

Requires `content.create`. Body: `languageId`, optional `levelId`, `title`, `explanation`, optional `structure`,
`examples` (≤10), `exceptions` and `displayOrder` (≥0).

Rules: the language must be active; a level must belong to that language (`VALIDATION_ERROR` with `levelId`); `title` is
unique per language (`RESOURCE_CONFLICT`). Success is `201` with the grammar point.

#### PATCH /api/v1/admin/grammar/:id

Requires `content.update`. Updates `title`, `explanation`, `structure`, `examples`, `exceptions`, `displayOrder` and
`levelId`; sending `levelId: null` clears the level. A level from another language is rejected with `VALIDATION_ERROR`.
Unknown ids return `RESOURCE_NOT_FOUND`.

#### POST /api/v1/admin/lessons/:lessonId/exercises

Requires `content.create`. Adds a single-question exercise to a lesson of a **DRAFT** course.

Body: `type` (`MULTIPLE_CHOICE`, `FILL_IN_BLANK` or `TRUE_FALSE`), `prompt`, type-specific `options` and `correctAnswer`
(DEC-026), optional `explanation`, `points` (1–100, default 1) and `displayOrder` (≥0).

Content violations return `400 VALIDATION_ERROR` with paths such as `options[1].id` or `correctAnswer.optionId`; an
unknown lesson is `RESOURCE_NOT_FOUND`; a non-DRAFT course is `RESOURCE_CONFLICT`. `correctAnswer` is included in the
staff response.

#### PATCH /api/v1/admin/exercises/:id

Requires `content.update`. Updates any authoring field while the parent course is `DRAFT`; the merged
`type`/`options`/`correctAnswer` combination is re-validated. Published or archived courses return `RESOURCE_CONFLICT`;
unknown ids return `RESOURCE_NOT_FOUND`.

#### POST /api/v1/admin/courses/:id/submit-review

Requires `content.submit_review`. The caller must be the stored author (`authorId`); a different caller is
`PERMISSION_DENIED`. Only `DRAFT` courses can be submitted (`RESOURCE_CONFLICT` otherwise). Success is `201` with the
course in `IN_REVIEW`.

#### POST /api/v1/admin/courses/:id/review

Requires `content.review`. Body `{ "decision": "APPROVED" | "REJECTED", "comment": "..." }`.

- The course must be `IN_REVIEW` (`RESOURCE_CONFLICT` otherwise).
- A reviewer equal to the course author is refused with `PERMISSION_DENIED` (DEC-027).
- `REJECTED` requires a non-empty comment (`VALIDATION_ERROR` with `comment`); rejection returns the course to `DRAFT`
  so the author can revise and resubmit.
- Success is `201` with `{ course, review }`; the review row is immutable (`content_reviews`).

#### POST /api/v1/admin/courses/:id/publish

Requires `content.publish`. Status: implemented (P3-11, DEC-028).

- Only `APPROVED` courses can be published; any other status is `RESOURCE_CONFLICT`.
- Unknown ids return `RESOURCE_NOT_FOUND`.
- In one transaction the course becomes `PUBLISHED` with `publishedAt` and `version`, every module, lesson and exercise
  of the course is flagged `isPublished`, one `lesson_versions` snapshot per lesson is written and a
  `publication_history` row is appended.
- `version` keeps the current value on the first publication and increments on a later publication.
- Success is `201` with the course projection (includes `status`, `publishedAt`, `version`).

#### GET /api/v1/admin/courses/:id/publications

Requires `course.read.any`. Status: implemented (P3-11).

Paginated publication history of a course, newest first, items `{ id, courseId, publishedById, version, publishedAt }`.
Unknown ids return `RESOURCE_NOT_FOUND`.

#### GET /api/v1/admin/lessons/:id/versions

Requires `course.read.any`. Status: implemented (P3-11).

Paginated immutable lesson snapshots, newest version first, items
`{ id, lessonId, version, title, summary, contentBlocks, estimatedMinutes, publishedAt, createdAt }`. Unknown lessons
return `RESOURCE_NOT_FOUND`.

Every other endpoint in this inventory is not implemented yet. This list is a proposed endpoint inventory, not
permission to implement all endpoints immediately.

## 4. Pagination

Status: APPROVED (OD-API-03, DEC-014, 2026-12-14).

Collection endpoints use two query parameters:

```text
GET /api/v1/courses?page=1&pageSize=20
```

Proposed values:

| Parameter  | Default | Minimum | Maximum |
| ---------- | ------- | ------- | ------- |
| `page`     | 1       | 1       | —       |
| `pageSize` | 20      | 1       | 100     |

Rules:

- Invalid or out-of-range values are rejected with `VALIDATION_ERROR`; they are never silently clamped in a way the
  client cannot detect.
- Pagination information is returned in `meta.pagination` (`page`, `pageSize`, `total`, `totalPages`) as defined in
  section 2.
- `pageSize` replaces the earlier `limit` example; `limit` is not part of the contract.
- Single-resource endpoints never return `meta.pagination`.
- Unbounded collection responses are not permitted, including admin and export endpoints.

## 5. Validation

Validate:

- Required fields.
- String lengths.
- Email format.
- Enum values.
- Numeric boundaries.
- IDs.
- Pagination.
- Nested payloads.
- File metadata.

Never rely only on frontend validation.

## 6. Authorization

Each endpoint must document:

- Authentication requirement.
- Required permission.
- Resource ownership condition.
- Entitlement requirement, if applicable.

## 7. OpenAPI

All implemented endpoints must have:

- Summary.
- Description.
- Request DTO.
- Response DTO.
- Error responses.
- Authentication information.
- Authorization notes.

## 8. Contract Changes

Breaking API changes require:

1. Impact analysis.
2. Owner approval.
3. Updated DTOs.
4. Updated OpenAPI.
5. Updated tests.
6. Updated frontend consumers.
