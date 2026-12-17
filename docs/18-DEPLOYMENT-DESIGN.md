# Deployment Design – Polyglot Academy

**Version:** 1.0  
**Status:** Proposed

## 1. Deployment Goals

- Reproducible builds.
- Environment separation.
- Secure configuration.
- Health checks.
- Controlled releases.
- Backup and recovery.

## 2. Initial Topology

Proposed components:

- Nginx reverse proxy.
- Learner frontend.
- Admin frontend.
- NestJS API.
- FastAPI AI adapter.
- PostgreSQL.
- Redis.

Use Docker Compose for the initial deployment baseline.

## 3. Network Boundaries

- Public traffic enters through Nginx.
- Internal services communicate over private Docker networks.
- PostgreSQL must not be exposed publicly by default.
- Redis must not be exposed publicly by default.
- In development, every published Compose port is bound to `127.0.0.1`; in production no database or cache
  port is published at all.
- AI provider communication is outbound from FastAPI.
- Only required public ports should be exposed.

## 4. Routing

Proposed routing:

- / → learner frontend.
- /admin → admin frontend.
- /api/v1 → NestJS.
- Internal AI traffic → FastAPI.

Exact route and asset behavior must be validated against frontend routing.

## 5. Environment Configuration

Required environment categories:

### API
- Database connection.
- Redis connection.
- Authentication secrets.
- Cookie configuration.
- CORS configuration.
- AI service URL.
- VNPay configuration.

### AI Service
- Provider API key.
- Provider model.
- Timeout.
- Provider-specific configuration.

### Frontend
- Public API base URL.
- Public application configuration.

Never expose server-only secrets through Vite environment variables.

## 6. Container Rules

- Use production builds.
- Use non-root runtime users where practical.
- Pin major image versions.
- Keep images minimal.
- Use health checks.
- Avoid embedding secrets in images.
- Use persistent volumes for required state.
- Separate development and production Compose configurations.

## 7. Database Deployment

- Apply reviewed migrations.
- Back up before risky schema changes.
- Verify connectivity.
- Verify database readiness.
- Test restoration.

## 8. Release Process

1. Review Git changes.
2. Run CI checks.
3. Build images.
4. Deploy staging.
5. Run smoke tests.
6. Verify logs and health checks.
7. Obtain production approval.
8. Deploy production.
9. Monitor.
10. Roll back if required.

## 9. Unresolved Deployment Decisions

- Hosting provider.
- Domain.
- TLS management.
- Managed versus self-hosted PostgreSQL.
- Managed versus self-hosted Redis.
- Object storage.
- Backup provider.
- Monitoring provider.
- Expected traffic.
- Infrastructure budget.

See docs/17-OPEN-DECISIONS.md.

Operational procedures are specified in docs/13-DEPLOYMENT-OPERATIONS.md.