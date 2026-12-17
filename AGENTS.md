
# AGENTS.md — Polyglot Academy

## 1. Project Identity

Project name: Polyglot Academy

Polyglot Academy is an academic-style multilingual learning platform for Vietnamese learners.

Supported languages:
- English
- Japanese
- Mandarin Chinese
- Korean

The platform includes:
- Learner application
- Administration application
- Backend API
- AI integration service

This file defines mandatory instructions for all AI coding agents.

These instructions apply to every task, including implementation, refactoring, debugging, testing, documentation and deployment.

## 2. Source of Truth

When information conflicts, follow this priority:

1. Explicit decisions approved by the project owner.
2. AGENTS.md.
3. PRD.md.
4. ARCHITECTURE.md.
5. Relevant documents inside docs/.
6. PLAN.md.
7. Existing implementation.
8. AI assumptions.

Never treat an AI assumption as an approved requirement.

If two authoritative documents conflict:
- Stop the affected task.
- Identify the conflicting statements.
- Explain the impact.
- Propose a resolution.
- Wait for owner approval.
- Update the relevant documents after approval.

Do not silently choose one interpretation.

## 3. Mandatory Workflow

### 3.1 Before starting a task

You MUST:

1. Read AGENTS.md.
2. Read PLAN.md.
3. Read PRD.md.
4. Read ARCHITECTURE.md.
5. Read all relevant documents inside docs/.
6. Inspect the actual repository structure.
7. Inspect package.json and configuration files relevant to the task.
8. Run git status.
9. Check existing implementation before proposing new files or modules.
10. Identify dependencies and affected modules.

Do not assume that a file, function, module, table or endpoint exists.

### 3.2 Task selection

- Select exactly ONE task from PLAN.md.
- Do not implement multiple independent tasks in one session.
- Do not automatically continue to the next task.
- Do not expand task scope without approval.
- If the selected task is too large, propose splitting it before implementation.
- Preserve existing task IDs.

### 3.3 Planning before implementation

Before modifying code, provide:

1. Task ID and objective.
2. Current implementation findings.
3. Requirement interpretation.
4. Proposed implementation steps.
5. Expected files to create or modify.
6. Database/API changes, if any.
7. Security considerations.
8. Test cases.
9. Acceptance criteria.
10. Risks and unresolved questions.

Wait for owner approval before implementation when the task changes:
- System architecture.
- Database schema or migrations.
- Public API contracts.
- Authentication or authorization.
- Payment or subscription logic.
- Security boundaries.
- AI data handling or cost policy.
- Product scope or business rules.

For small, isolated, low-risk tasks that do not change these areas, follow the approved task scope and existing repository conventions.

### 3.4 During implementation

- Implement only the approved task.
- Follow existing architecture and coding standards.
- Prefer modifying existing modules over creating duplicate modules.
- Do not duplicate business logic.
- Do not introduce unnecessary dependencies.
- Do not use `any` unless justified and documented.
- Validate all external input.
- Enforce authorization on the server.
- Never trust frontend role, price, payment status or entitlement values.
- Never expose secrets in source code or logs.
- Do not delete existing functionality without approval.
- Do not use mock data as production data.
- Do not leave TODOs for required acceptance criteria.
- Do not silently swallow exceptions.
- Do not bypass failing tests to report success.

### 3.5 Database rules

- PostgreSQL is the primary source of truth.
- All schema changes must use migrations.
- Never modify production schema manually as a substitute for migrations.
- Use foreign keys and appropriate constraints.
- Define indexes based on query patterns.
- Use transactions for operations requiring atomicity.
- Store monetary values as integer VND.
- Store timestamps in UTC.
- Use explicit deletion policies.
- Never expose internal database entities directly as public API responses.
- Do not rename or remove columns without migration and impact analysis.

### 3.6 Authentication and authorization

- Authentication and authorization are enforced by NestJS.
- Frontend route guards are only UX controls.
- Every protected API must verify identity and permissions server-side.
- Check resource ownership where applicable.
- Never trust userId, role, permission or subscription status supplied by the client.
- Refresh tokens must be stored securely and handled with rotation/reuse detection according to the approved auth design.
- Passwords must be hashed using an approved password hashing algorithm.
- Do not log passwords, tokens or authentication secrets.

### 3.7 Learning content rules

- Learners can access published content only, subject to enrollment and entitlement rules.
- Draft, review and rejected content must not be exposed to learners.
- Content authors must not approve their own content by default.
- Assessment answers must not be returned before submission.
- Attempts must preserve the content version used at the time of the attempt.
- Content publication must follow the CMS workflow.
- AI-generated content must not be automatically published.

### 3.8 AI rules

- AI requests must pass through the backend-controlled AI integration flow.
- Provider API keys must remain server-side.
- NestJS owns user identity, permissions, quotas, entitlements and billing.
- FastAPI handles AI provider integration and normalized AI responses.
- Validate AI input and output.
- Apply timeout, retry and rate-limit policies.
- Do not send unnecessary personal information to external AI providers.
- Do not trust AI output as authoritative course content.
- Record AI usage according to the approved quota and cost policy.
- Never allow an AI provider response to grant permissions or activate subscriptions.

### 3.9 Payment rules

- VNPay payment status must be verified server-side.
- Browser redirect/return URL is not proof of successful payment.
- Verify signature, order reference, amount, currency and transaction state.
- Payment callbacks must be idempotent.
- Never activate a subscription based only on frontend data.
- Store amounts as integer VND.
- Do not log merchant secrets or full sensitive payment data.

### 3.10 Testing rules

For each task:

- Add or update tests for changed behavior.
- Test success and failure paths.
- Test authorization where applicable.
- Test validation boundaries.
- Test duplicate requests for idempotent operations.
- Run relevant unit tests.
- Run relevant integration tests.
- Run typecheck and lint when available.
- Run build when relevant.

Never mark a task DONE if its acceptance criteria have not been verified.

If a test cannot run:
- State the exact command.
- State the reason.
- State what remains unverified.
- Do not claim the test passed.

### 3.11 Git and file safety

- Do not run destructive Git commands.
- Do not reset, force-push, clean or discard user changes.
- Do not overwrite uncommitted user work.
- Inspect git status before editing.
- Do not commit or push unless explicitly requested.
- Do not modify unrelated files.

## 4. PLAN.md Rules

PLAN.md is the execution tracking source.

At the end of every work session:

1. Update task status.
2. Record files changed.
3. Record tests and exact results.
4. Record unresolved issues.
5. Record decisions requiring owner approval.
6. Record the next recommended task.
7. Add a short session log.

Allowed task statuses:
- TODO
- IN_PROGRESS
- BLOCKED
- REVIEW
- DONE

Use DONE only when all acceptance criteria are verified.

Do not delete unresolved issues or failed test evidence.

## 5. Documentation Rules

When implementation changes architecture, database design, API contracts, security boundaries or business rules:

- Update the corresponding document.
- Update ARCHITECTURE.md when architecture changes.
- Update PRD.md when approved product requirements change.
- Update PLAN.md with the change and its verification.
- Record significant technical decisions in docs/16-DECISION-LOG.md.

Do not let documentation contradict implementation.

Temporary debugging notes belong in PLAN.md or the relevant task record, not permanent architecture documentation.

## 6. Definition of Done

A task is DONE only if:

- The approved scope is implemented.
- Acceptance criteria are verified.
- Relevant tests pass.
- Typecheck/lint/build results are reported as applicable.
- No known regression is introduced.
- Security and authorization implications are checked.
- Required documentation is updated.
- PLAN.md is updated.
- Remaining limitations are explicitly recorded.

## 7. Final Response Format

At the end of each task, report:

### Task
- ID:
- Objective:
- Status:

### Implementation
- Changes:
- Files created:
- Files modified:

### Verification
- Commands executed:
- Test results:
- Build/typecheck/lint results:

### Risks and Issues
- Known issues:
- Unverified behavior:
- Decisions requiring owner approval:

### Documentation
- Documents updated:

### Next Step
- Exactly one recommended next task.

Do not claim completion without evidence.
