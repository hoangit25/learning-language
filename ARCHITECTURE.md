
# ARCHITECTURE — Polyglot Academy

Version: 1.0
Status: Baseline proposal — requires owner approval

## 1. Architecture Goals

- Maintain a clear separation of responsibilities.
- Keep the initial system simple enough for a small development team.
- Support future growth without premature distributed complexity.
- Make business rules testable.
- Keep payment and authorization logic server-controlled.
- Isolate external AI providers behind an adapter.

## 2. High-Level Architecture

```text
                    Internet
                       |
                    Nginx
                       |
          +------------+------------+
          |                         |
      Learner Web                Admin Web
       React/Vite                 React/Vite
          |                         |
          +------------+------------+
                       |
                 NestJS REST API
                    /api/v1
                       |
       +---------------+----------------+
       |               |                |
   PostgreSQL        Redis          FastAPI
   Main database     Cache          AI Adapter
       |               |                |
       |               |          External AI API
       |
   Object Storage
   for media files

                 External VNPay
                       |
                 Verified IPN
                       |
                   NestJS API
```

## 3. Monorepo Structure

```text
polyglot-academy/
├── apps/
│   ├── web/
│   ├── admin/
│   ├── api/
│   └── ai-service/
│
├── packages/
│   ├── shared-types/
│   ├── api-contracts/
│   └── shared-config/
│
├── infrastructure/
│   ├── docker/
│   └── nginx/
│
├── docs/
├── prompts/
├── AGENTS.md
├── PRD.md
├── ARCHITECTURE.md
├── PLAN.md
├── README.md
└── pnpm-workspace.yaml
```

The actual directory structure must be verified before implementation.

Do not create every directory in one task. Create only what the selected task requires.

## 4. Technology Baseline

### Learner Web
- React
- TypeScript
- Vite
- Tailwind CSS
- React Router
- TanStack Query
- Axios or an approved HTTP client

### Admin Web
- React
- TypeScript
- Vite
- Tailwind CSS
- Shared API contracts where appropriate

### Backend
- NestJS
- TypeScript
- REST API
- OpenAPI / Swagger
- PostgreSQL
- Redis

### AI Adapter
- Python
- FastAPI
- External AI provider SDK or HTTP integration

### Infrastructure
- Docker
- Docker Compose
- Nginx

Exact package versions must be selected and pinned during project initialization.

Do not upgrade major versions without checking compatibility and approval.

## 5. Backend Architecture

NestJS uses a modular monolith.

Suggested modules:

```text
apps/api/src/
├── common/
├── config/
├── database/
├── modules/
│   ├── auth/
│   ├── users/
│   ├── roles/
│   ├── languages/
│   ├── learning-frameworks/
│   ├── courses/
│   ├── course-modules/
│   ├── lessons/
│   ├── content-review/
│   ├── vocabulary/
│   ├── grammar/
│   ├── exercises/
│   ├── assessments/
│   ├── enrollments/
│   ├── progress/
│   ├── ai-gateway/
│   ├── entitlements/
│   ├── billing/
│   ├── payments/
│   ├── notifications/
│   ├── audit/
│   └── health/
└── main.ts
```

This is a logical target, not an instruction to generate all modules immediately.

Each module should own its business logic and expose clear interfaces.

Avoid circular dependencies.

Shared utilities must not become a place for unrelated business logic.

## 6. Responsibility Boundaries

### React Learner Web
- Learner user interface.
- Form state.
- Client-side validation for usability.
- API requests.
- Rendering authorized data.

It must not decide authoritative permissions, payment state or subscription entitlements.

### React Admin
- Administrative user interface.
- Content editing.
- Review workflow interface.
- User and operational management interface.

It must not bypass backend permission checks.

### NestJS API
Authoritative owner of:
- Identity.
- Sessions.
- Roles and permissions.
- Business rules.
- Learning records.
- Course access.
- Subscription entitlements.
- Orders and payment state.
- AI quota authorization.
- Audit records.

### FastAPI AI Service
Responsible for:
- External AI provider adapters.
- Prompt templates and versions.
- Provider request normalization.
- Output normalization.
- Timeouts and retry policy.
- Provider error mapping.
- AI evaluation support.

It must not own:
- User authentication.
- Role management.
- Subscription billing.
- Payment activation.
- Authoritative AI quota balances.

### PostgreSQL
Primary persistent data store and source of truth.

### Redis
Used for:
- Cache.
- Rate limiting.
- Temporary state.
- Distributed locks only when justified.

Redis must not replace PostgreSQL for permanent business records.

## 7. API Conventions

- Base path: `/api/v1`.
- Use REST conventions.
- Validate request DTOs.
- Use consistent response and error formats.
- Paginate collection endpoints.
- Document endpoints with OpenAPI.
- Do not expose ORM entities directly.
- Keep public API DTOs separate from internal persistence models.

Breaking API changes require approval and versioning consideration.

## 8. Data Architecture

- PostgreSQL is the main relational database.
- Use migrations for schema changes.
- Define foreign keys and constraints.
- Use transactions for multi-record business operations.
- Use indexes based on real query requirements.
- Use object storage for large media assets.
- Store file metadata and ownership in PostgreSQL.

The detailed schema belongs in docs/03-DATABASE-DESIGN.md.

## 9. AI Request Flow

```text
Learner Web
    |
    v
NestJS API
    |
    |-- Authenticate user
    |-- Check permission
    |-- Check entitlement
    |-- Check quota
    |-- Validate input
    |
    v
FastAPI AI Adapter
    |
    v
External AI Provider
    |
    v
FastAPI normalized response
    |
    v
NestJS records usage and returns response
```

NestJS must remain authoritative for user and billing state.

## 10. Payment Flow

```text
Student
   |
   v
NestJS creates pending order
   |
   v
NestJS creates signed VNPay payment URL
   |
   v
Student pays on VNPay
   |
   v
VNPay sends IPN
   |
   v
NestJS verifies signature and transaction
   |
   v
NestJS processes idempotently
   |
   v
Subscription entitlement is activated
```

Browser return URL is for user experience only.

It is not proof of successful payment.

## 11. Security Boundaries

- Secrets remain server-side.
- FastAPI is not publicly exposed unless explicitly required.
- NestJS validates identity and authorization.
- Admin APIs require explicit permissions.
- Resource ownership must be checked.
- Payment callbacks must be verified.
- External AI requests must follow data minimization.
- Logs must redact credentials and tokens.

See docs/05-AUTHORIZATION-RBAC.md, docs/09-PAYMENT-VNPAY.md and docs/11-SECURITY.md.

## 12. Deployment Baseline

Initial deployment target:
- Docker Compose.
- Nginx reverse proxy.
- Learner Web container.
- Admin Web container.
- NestJS API container.
- FastAPI AI container.
- PostgreSQL service.
- Redis service.

Production secrets must be supplied through secure environment configuration.

Do not commit production `.env` files.

## 13. Explicit Non-Goals

Do not introduce without approval:
- Kubernetes.
- Kafka.
- RabbitMQ.
- Service mesh.
- Independent microservices for each domain.
- Multiple databases for the same business domain.
- Event sourcing.
- CQRS framework.
- GraphQL.
- Self-hosted LLM infrastructure.

## 14. Architecture Change Procedure

For every proposed architecture change:

1. Describe the current design.
2. Describe the proposed design.
3. Explain why the current design is insufficient.
4. Identify affected modules and documents.
5. Explain migration and compatibility impact.
6. Explain operational and security impact.
7. Wait for owner approval.
8. Update this file and docs/16-DECISION-LOG.md.
9. Update PLAN.md.

Never silently change architecture.
