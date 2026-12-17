
# Deployment and Operations

This document covers operational procedures only. The deployment design baseline is docs/18-DEPLOYMENT-DESIGN.md.

## 1. Environments

Separate:
- Local development.
- Test.
- Staging.
- Production.

Never reuse production secrets in local development.

## 2. Container Architecture

Initial Docker Compose services may include:
- learner-web
- admin-web
- api
- ai-service
- postgres
- redis
- nginx

Add services only when required by the approved architecture.

## 3. Environment Configuration

Maintain:
- .env.example files.
- Environment validation.
- Separate production secrets.
- Documented required variables.

Server-side variables are validated by a single schema in `packages/shared-config` (`envSchema`); the
NestJS API adapts it through `apps/api/src/config/env.validation.ts` and refuses to start with a
readable list of invalid variables. The AI adapter keeps its own pydantic settings because it is a
separate Python runtime, but uses the same variable names.

Never commit actual credentials.

## 4. Health Checks

Provide appropriate health checks for:
- API.
- AI adapter.
- PostgreSQL.
- Redis.
- Frontend delivery where applicable.

A health check must reflect the service's actual readiness.

## 5. Database Operations

Document:
- Migration procedure.
- Backup procedure.
- Restore procedure.
- Retention.
- Recovery testing.

A backup is not considered reliable until restore has been tested.

## 6. Logging and Monitoring

Monitor:
- API errors.
- Request latency.
- Database availability.
- Redis availability.
- AI provider failures.
- Payment callback failures.
- Authentication anomalies.

Redact secrets and sensitive information.

## 7. Deployment Process

1. Validate code.
2. Run tests.
3. Build images.
4. Apply reviewed migrations.
5. Deploy staging.
6. Run acceptance tests.
7. Approve production release.
8. Deploy production.
9. Verify health.
10. Monitor errors.

## 8. Rollback

Define:
- Application rollback.
- Database compatibility.
- Configuration rollback.
- Incident communication.

Do not assume database migrations can always be rolled back safely.
