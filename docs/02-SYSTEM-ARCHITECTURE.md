
# System Architecture Details

## 1. Architectural Style

Initial architecture: Monorepo + Modular Monolith + AI Adapter.

Do not create distributed microservices without owner approval.

## 2. Application Boundaries

### Learner Web
Responsible for student-facing presentation and interaction.

### Admin Web
Responsible for administrative workflows.

### NestJS API
Responsible for authoritative business logic.

### FastAPI
Responsible for communication with external AI providers.

## 3. Dependency Direction

- Presentation applications call backend APIs.
- Backend modules may depend on shared infrastructure abstractions.
- Domain modules must not depend on frontend applications.
- FastAPI must not directly access NestJS internal modules.
- Frontend applications must not access PostgreSQL or Redis directly.

## 4. Backend Module Structure

A typical NestJS module may contain:

```text
module-name/
├── module-name.module.ts
├── module-name.controller.ts
├── module-name.service.ts
├── dto/
├── entities/
├── repositories/
├── policies/
└── tests/
```

This is a guideline, not a requirement to create empty folders.

Use the simplest structure consistent with the module's complexity.

## 5. Module Responsibilities

| Module | Responsibility |
|---|---|
| Auth | Login, registration, sessions |
| Users | User profile and status |
| Roles | Roles and permissions |
| Languages | Supported languages |
| Learning Frameworks | Level systems and versions |
| Courses | Course metadata |
| Lessons | Lesson content |
| Content Review | Review and publication |
| Vocabulary | Vocabulary records |
| Grammar | Grammar records |
| Exercises | Exercise definitions |
| Assessments | Attempts and scoring |
| Enrollments | Course access |
| Progress | Learning progress |
| AI Gateway | AI authorization and orchestration |
| Entitlements | Feature access |
| Billing | Plans and subscriptions |
| Payments | Payment transactions |
| Audit | Sensitive operation history |

## 6. Communication

- REST over HTTPS for application APIs.
- HTTP integration between NestJS and FastAPI.
- PostgreSQL for persistent business data.
- Redis for temporary/cache operations.

No message broker is required for the initial MVP.

## 7. Failure Handling

External dependencies may fail.

The system must:
- Set request timeouts.
- Map provider failures to stable internal errors.
- Avoid exposing provider credentials or raw internal exceptions.
- Preserve transaction consistency.
- Avoid retrying non-idempotent operations blindly.

## 8. Architecture Review

Any change to application boundaries, data ownership or communication patterns requires owner approval.
