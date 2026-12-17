
# Software Requirements Specification — Polyglot Academy

## 1. Purpose

Define functional and non-functional requirements for Polyglot Academy.

## 2. Functional Requirements

### FR-001: Account Registration
The system shall allow a guest to register an account using approved registration fields.

Approved fields (DEC-019): `email`, `password`, `displayName`. Email is unique and
case-insensitive; `displayName` is 1-100 characters.

Acceptance:
- Required fields are validated.
- Duplicate account identifiers are rejected.
- Passwords are never stored in plaintext.
- Registration failures return consistent errors.

### FR-002: Authentication
The system shall authenticate users and create a secure session.

Acceptance:
- Invalid credentials are rejected.
- Session creation is recorded.
- Tokens are not exposed in logs.
- Logout revokes the appropriate session.

### FR-003: Course Catalogue
The system shall display published courses.

Acceptance:
- Draft and unpublished courses are not visible to learners.
- Filtering and pagination are supported.
- Course detail includes learning objectives and level information.

### FR-004: Enrollment
The system shall allow eligible users to enroll in courses.

Acceptance:
- Enrollment rules are checked server-side.
- Duplicate enrollment is handled safely.
- Ineligible users cannot bypass access rules through direct API calls.

### FR-005: Lesson Access
The system shall allow learners to access lessons permitted by their enrollment and entitlement.

Acceptance:
- Only published lessons are returned.
- Access rules are enforced server-side.
- Lesson content is associated with a version.

### FR-006: Exercise Submission
The system shall accept learner exercise submissions.

Acceptance:
- Input is validated.
- Attempt history is recorded.
- Answer keys are not returned before submission.
- Duplicate submissions are handled according to the attempt policy.

### FR-007: Progress
The system shall track learning progress.

Acceptance:
- Progress is linked to the correct learner and course.
- Progress updates are consistent.
- Historical attempts are preserved.

### FR-008: Content Management
Authorized editors shall create and edit educational content.

Acceptance:
- Editor permissions are checked server-side.
- Draft content is not publicly visible.
- Changes are auditable.

### FR-009: Content Review
Authorized reviewers shall review submitted content.

Acceptance:
- Review actions are recorded.
- Rejection requires a reason.
- An author cannot approve their own content by default.
- Only approved content can be published.

### FR-010: AI Assistance
Eligible learners shall be able to use configured AI learning features.

Acceptance:
- Identity and entitlement are checked by NestJS.
- Quota is checked server-side.
- Provider failures do not corrupt learning records.
- Usage is recorded according to the approved policy.

### FR-011: Subscription
The system shall manage plans and subscriptions.

Acceptance:
- Entitlement is derived from authoritative backend records.
- Expired or inactive subscriptions do not grant paid access.
- Subscription changes are auditable.

### FR-012: Payment
The system shall process VNPay payments.

Acceptance:
- Payment signatures are verified.
- Amount and order references are checked.
- Duplicate callbacks do not duplicate activation.
- Browser redirects do not independently activate subscriptions.

## 3. Non-Functional Requirements

### NFR-001 Security
Protected operations require server-side authorization.

### NFR-002 Reliability
Critical business operations use transactions and idempotency where appropriate.

### NFR-003 Performance
Collections use pagination. Expensive external calls have timeouts.

### NFR-004 Maintainability
Modules have clear responsibilities and automated tests.

### NFR-005 Internationalization
The system supports Unicode and CJK text.

### NFR-006 Observability
Errors and important business events are logged with request correlation identifiers.

## 4. Requirement Traceability

Every implementation task should reference one or more requirements.

Do not implement requirements that have no approved source.
