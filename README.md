# Polyglot Academy

An academic language-learning platform for Vietnamese learners.

## Supported Languages

- English
- Japanese
- Mandarin Chinese
- Korean

## Technology Stack

- React + TypeScript + Vite
- NestJS
- FastAPI
- PostgreSQL
- Redis
- Docker Compose
- Nginx
- VNPay

## Project Structure

```text
apps/
  web/
  admin/
  api/
  ai-service/

packages/
  shared-types/
  api-contracts/
  shared-config/

infrastructure/
  docker/
  nginx/

docs/
prompts/
```

See ARCHITECTURE.md for the approved technical structure.

## Documentation

| File | Purpose |
|---|---|
| AGENTS.md | AI development rules |
| PRD.md | Product requirements |
| ARCHITECTURE.md | Technical architecture |
| PLAN.md | Tasks and progress |
| docs/00-PROJECT-OVERVIEW.md | Project entry point |
| docs/01-SRS.md | System requirements |
| docs/02-SYSTEM-ARCHITECTURE.md | Architecture details |
| docs/03-DATABASE-DESIGN.md | Database design |
| docs/04-API-SPECIFICATION.md | API conventions and endpoint inventory |
| docs/05-AUTHORIZATION-RBAC.md | Authentication and authorization |
| docs/06-LEARNING-DOMAIN.md | Learning domain specification |
| docs/07-CONTENT-CMS-WORKFLOW.md | Content review and publishing workflow |
| docs/08-AI-SERVICE-DESIGN.md | AI service design |
| docs/09-PAYMENT-VNPAY.md | VNPay payment specification |
| docs/10-UI-UX-GUIDELINES.md | UI/UX guidelines |
| docs/11-SECURITY.md | Security requirements |
| docs/12-TESTING-STRATEGY.md | Testing strategy |
| docs/13-DEPLOYMENT-OPERATIONS.md | Deployment and operations |
| docs/14-CODING-STANDARDS.md | Coding standards |
| docs/15-ERROR-HANDLING-LOGGING.md | Error handling and logging |
| docs/16-DECISION-LOG.md | Architecture and product decision log |
| docs/17-OPEN-DECISIONS.md | Consolidated register of unresolved decisions |
| docs/18-DEPLOYMENT-DESIGN.md | Deployment design baseline |
| docs/adr/ADR-TEMPLATE.md | ADR template |

Document numbers are stable identifiers. Do not renumber documents without updating every reference.

## AI Development Workflow

1. Read AGENTS.md.
2. Read PLAN.md.
3. Read PRD.md and ARCHITECTURE.md.
4. Inspect the repository and Git status.
5. Select one task.
6. Propose a plan and wait for approval.
7. Implement and test.
8. Update PLAN.md.

## Current Project Status

Phase 0 is complete: the owner approved the baseline and DEC-007..DEC-014 on 2026-12-14.

Phase 1 (monorepo foundation) is complete: the pnpm workspace, learner and admin frontends, the
NestJS API, the FastAPI AI adapter, PostgreSQL, Redis, Docker Compose, environment validation, CI and
the end-to-end local workflow are verified. Phase 2 (authentication and authorization) starts once the
owner approves OD-AUTH-01/02/03. See PLAN.md for task-level status and the open decisions register in
docs/17-OPEN-DECISIONS.md.

## Environment Variables

Never commit real credentials.

Use `.env.example` for variable names and safe example values.

Production secrets must be configured securely outside source control.

## Development

Tooling baseline approved in DEC-011 (pnpm 9, Node.js >= 20).

```bash
# 1. Enable pnpm (one time)
corepack enable pnpm
# or: npm install -g pnpm@9.0.0

# 2. Install workspace dependencies from the lockfile
pnpm install

# 3. Compile shared packages (required before typecheck/dev/test of the API)
pnpm build:packages

# 4. Start the development services
pnpm dev

# 5. Quality gates
pnpm typecheck
pnpm lint
pnpm test

# 6. Auth E2E (PostgreSQL container required; uses a disposable test database)
#    PowerShell: $env:TEST_DATABASE_URL='postgresql://postgres:postgres@localhost:5433/polyglot_academy_test?schema=public'
pnpm test:e2e

# 7. Infrastructure (PostgreSQL, Redis)
pnpm docker:up
pnpm docker:down
```

`pnpm build:packages` compiles `packages/shared-config` to `dist/`; the root `dev`, `typecheck`,
`test` and `test:coverage` scripts already run it first, so the manual step is only needed when
running a single workspace command directly.

Packages and applications that have not been initialized yet (`apps/ai-service`) are skipped automatically because the aggregate root scripts use `pnpm -r --if-present`.

### Applications

| Application | Port | Notes |
|---|---|---|
| Learner web (`apps/web`) | 3000 | Proxies `/api` to the API on port 4000 |
| Admin web (`apps/admin`) | 3001 | `noindex`; proxies `/api` to the API on port 4000 |
| API (`apps/api`) | 4000 | Base path `/api/v1`; Swagger UI at `/api/docs`; health at `/health` |

Both frontends share one design-token preset (`packages/shared-config/tailwind-preset.cjs`) so
colours, typography, radius and shadows cannot drift apart (docs/10 section 9).

### Continuous integration

`.github/workflows/ci.yml` runs on every push and pull request to `master` (the repository's default
branch; rename the filters together with the branch).

| Job | What it does |
|---|---|
| JS quality gates | `pnpm install --frozen-lockfile`, `prisma generate`, `pnpm lint`, `pnpm typecheck`, `pnpm format:check:code` |
| JS tests | PostgreSQL 16 + Redis 7 services, Prisma generate/migrate only when a model exists, `pnpm test:coverage`, coverage artifacts |
| AI service tests | Python 3.12, `pip install -r requirements-dev.txt`, `python -m pytest` (provider mocked) |
| Build | `pnpm build` (after the three jobs above) plus `dist` artifacts |
| Dependency audit | informational `pnpm audit --prod` |

No repository secret is required today. Codecov and Snyk are intentionally not wired: both need
owner-provided tokens (`CODECOV_TOKEN`, `SNYK_TOKEN`), so coverage is uploaded as a workflow artifact
and `pnpm audit` takes Snyk's place. Docker image builds are deferred to P8-02, when the four
Dockerfiles exist. `pnpm format:check:code` covers code and configuration only; Markdown formatting
is still pending a decision (KI-02).

### AI adapter (`apps/ai-service`)

Python 3.12 + FastAPI. It is not part of the pnpm workspace, so the aggregate `pnpm` scripts skip it.

```bash
cd apps/ai-service
python -m venv .venv
# Windows
.venv\Scripts\python -m pip install -r requirements-dev.txt
# macOS / Linux
# source .venv/bin/activate && pip install -r requirements-dev.txt

# Tests (provider mocked, no network, no API key needed)
.venv\Scripts\python -m pytest

# Run the adapter on port 8000
.venv\Scripts\python -m uvicorn app.main:app --reload --port 8000
```

`GET /health` reports `degraded` until `OPENROUTER_API_KEY` is set. Copy
`apps/ai-service/.env.example` to `apps/ai-service/.env` for local configuration. The API key is
server-side only and must never reach a browser.

### Database (PostgreSQL)

```bash
pnpm docker:up     # starts PostgreSQL (and Redis) from infrastructure/docker/docker-compose.yml
pnpm docker:down   # stops them; named volumes are kept
```

Local connection string (same as `.env.example`):

```text
postgresql://postgres:postgres@localhost:5432/polyglot_academy?schema=public
```

If another PostgreSQL server already listens on host port 5432, publish the container on a different
loopback port with a local override file (Compose merges port lists, so `!override` is required):

```yaml
services:
  postgres:
    ports: !override
      - '127.0.0.1:5433:5432'
```

Then point `DATABASE_URL` at the same port. Compose does not read a port variable yet; parameterising
it is an open item recorded as KI-21 in PLAN.md.

The container script `infrastructure/docker/init-scripts/01-init-extensions.sql` only enables
extensions (`uuid-ossp`, `pgcrypto`, `citext`, `pg_trgm`). Every table, enum type and index is
created by Prisma migrations (DEC-007); the init script must never contain application DDL.

Verify the environment:

```bash
docker compose -f infrastructure/docker/docker-compose.yml exec postgres pg_isready -U postgres -d polyglot_academy
docker compose -f infrastructure/docker/docker-compose.yml exec postgres psql -U postgres -d polyglot_academy -c "select extname from pg_extension order by 1"
docker compose -f infrastructure/docker/docker-compose.yml exec postgres psql -U postgres -d polyglot_academy -c "\dt"
```

The `\dt` command lists the identity tables created by the first migration
(`users`, `roles`, `permissions`, `role_permissions`, `user_roles`, `refresh_tokens`,
`password_reset_tokens`) plus Prisma's `_prisma_migrations` bookkeeping table.

### Database migrations and seed

```bash
pnpm db:generate        # prisma generate (runs on install-free workflows too)
pnpm db:migrate         # prisma migrate dev: create + apply a migration from schema.prisma
pnpm db:migrate:deploy  # prisma migrate deploy: apply committed migrations (CI / production)
pnpm db:seed            # build shared packages, then upsert the role and permission catalogues
```

Migrations live in `apps/api/prisma/migrations/` and are committed with the code. Never edit an
already applied migration and never change the schema with `db push` outside a throwaway database.
`pnpm db:seed` is idempotent; it seeds the five roles (DEC-016) and 26 permissions (DEC-017) but no
accounts — the first administrator is created in P2-09 with environment-supplied credentials.

### Cache (Redis)

```bash
docker compose -f infrastructure/docker/docker-compose.yml up -d redis
docker compose -f infrastructure/docker/docker-compose.yml exec redis redis-cli PING   # PONG
```

Local URL: `redis://localhost:6379` with `REDIS_TLS=false`. The development container runs
`redis:7-alpine` with a 256 MB `maxmemory` limit and the `allkeys-lru` eviction policy, so it behaves
like a cache rather than a database.

Redis is for cache, rate limiting and temporary state only; PostgreSQL remains the source of truth
(ARCHITECTURE.md section 6). Never keep business records only in Redis.

### Docker Compose details

- Project name is fixed (`polyglot-academy`), so volumes are `polyglot-academy_postgres_data`,
  `polyglot-academy_redis_data` and `polyglot-academy_pgadmin_data`. Container names are project-scoped
  (`polyglot-academy-postgres-1`), which keeps separate checkouts from colliding.
- Only PostgreSQL and Redis start by default. pgAdmin and Redis Commander require the `tools` profile:

  ```bash
  docker compose -f infrastructure/docker/docker-compose.yml --profile tools up -d
  ```

- Every published port is bound to `127.0.0.1`, so the development database and cache are not reachable
  from the network.
- Optional credentials (pgAdmin, Redis Commander, PostgreSQL password) are read from
  `infrastructure/docker/.env`; copy `infrastructure/docker/.env.example` to create it. Values are
  development-only and must never be reused in production.
- `docker compose down` keeps named volumes; only `down -v` deletes data (never run that against a
  database you care about).

The API validates its environment on startup (`apps/api/src/config/env.validation.ts`). Copy
`apps/api/.env.example` to `apps/api/.env` and set at least `DATABASE_URL` and `JWT_SECRET`
(32+ characters) before running `pnpm --filter @polyglot/api run dev`.

`GET /health` probes PostgreSQL with a 5-second bound and reports `database: "ok" | "down"`;
the overall status becomes `degraded` while a wired dependency is down. Redis and the AI adapter
stay `unconfigured` until their clients are added (P7 / P5).

Password recovery sends email through the optional `SMTP_*` variables. Without them the API still
creates the single-use token (15 minutes) but sends nothing and logs a warning; point `SMTP_*` at a
Mailtrap sandbox or a real mailbox to exercise the flow end to end.

Do not run `pnpm install` with `--no-frozen-lockfile` in CI; the lockfile is authoritative.

Markdown files are intentionally excluded from `pnpm format`; only code and configuration files are auto-formatted.

## Branch and pull-request workflow

- Task work happens on `feature/<task-id>-<slug>`, `fix/<slug>` or `chore/<slug>` branches.
- Every branch is pushed and opened as a pull request into `master`; CI must pass on the pull request.
- Pull requests are squash-merged into `master` after the checks are green; `PLAN.md` is updated in the
  same branch so the task record ships with its code.

## License

OPEN – Project owner decision required.