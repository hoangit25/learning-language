# Open Decisions Register — Polyglot Academy

Version: 1.0
Status: Living document — no entry is approved until the project owner approves it

## 1. Purpose

This document consolidates every unresolved decision that is currently recorded as open across the project documentation.

It does not create requirements and it does not approve anything. It only aggregates decisions that are already marked as open in the source documents, so that the owner can review them in one place.

Aggregated from:

- PRD.md section 11 (Open Product Decisions)
- PLAN.md section 12 (Open Decisions)
- docs/03-DATABASE-DESIGN.md section 7 (Important Unresolved Decisions)
- docs/06-LEARNING-DOMAIN.md sections 6, 9 and 11 (Block format, Exercise types, Progress rules)
- docs/08-AI-SERVICE-DESIGN.md sections 6, 7 and 8 (Data privacy, Quota and cost, Reliability)
- docs/09-PAYMENT-VNPAY.md sections 6 and 10 (State management, Open Decisions)
- docs/18-DEPLOYMENT-DESIGN.md section 9 (Unresolved Deployment Decisions)
- docs/04-API-SPECIFICATION.md section 2 (Response Convention)
- docs/05-AUTHORIZATION-RBAC.md sections 2, 3 and 5 (Roles, Permissions, Session Requirements)
- docs/07-CONTENT-CMS-WORKFLOW.md section 3 (Content Lifecycle)
- docs/14-CODING-STANDARDS.md section 6 (Naming)
- docs/15-ERROR-HANDLING-LOGGING.md section 2 (Error Categories)
- AGENTS.md section 3.6 (Password hashing algorithm)
- README.md (License and Development sections)

The source documents remain authoritative for the exact wording and scope of each decision. If this register and a source document disagree, the source document wins and this register must be corrected.

## 2. Rules

1. No value in this register may be invented by an AI agent or a developer.
2. A decision is resolved only when the project owner approves it and the corresponding source document is updated.
3. A decision that affects long-term product or technical direction must also be recorded in docs/16-DECISION-LOG.md.
4. Do not start a blocking task on an assumption while its decision is still OPEN.
5. Do not delete a resolved entry or its evidence; change its status and record the outcome.

## 3. Status Values

- OPEN — no decision recorded.
- PROPOSED — a recommendation exists in a source document, awaiting owner approval.
- APPROVED — owner approved and the source documents were updated.
- DEFERRED — explicitly postponed; the blocking task must exclude it.

## 4. Product and Scope

| ID | Decision required | Status | Blocks | Source |
|---|---|---|---|---|
| OD-PROD-01 | Exact MVP release boundary | OPEN | P0-01, P0-10 | PRD.md section 8 |
| OD-PROD-02 | Course access rules for free and paid users | APPROVED | ~~P4-03~~ | PRD.md section 11; resolved by DEC-029 (enroll any PUBLISHED course, `full` for free, `payment_required` for paid until Phase 6 entitlements, 2026-12-25) |
| OD-PROD-03 | Approved registration fields | APPROVED | ~~P2-03~~ | docs/01-SRS.md FR-001; resolved by DEC-019 (email, password, displayName, 2026-12-16) |
| OD-PROD-04 | Additional content lifecycle states (e.g. ARCHIVED) and their semantics | APPROVED | ~~P3-10~~ | docs/07-CONTENT-CMS-WORKFLOW.md section 3; resolved by DEC-024 (ARCHIVED hidden, no new enrollments, existing learners continue, 2026-12-17) |
| OD-PROD-05 | Initial UI language scope (Vietnamese first) and additional UI languages | OPEN | P1-04 | PRD.md section 10 |
| OD-PROD-06 | Project license | OPEN | P8-08 | README.md section License |

## 5. Learning and Progress Rules

| ID | Decision required | Status | Blocks | Source |
|---|---|---|---|---|
| OD-LEARN-01 | Structured lesson content block format | APPROVED | ~~P3-06~~ | docs/06-LEARNING-DOMAIN.md section 6; resolved by DEC-025 (JSON blocks v1: heading/paragraph/list/image/audio/note, Markdown text, 2026-12-23) |
| OD-LEARN-02 | Lesson completion condition | OPEN | P4-09 | docs/06-LEARNING-DOMAIN.md section 11 |
| OD-LEARN-03 | Exercise completion condition | OPEN | P4-09 | docs/06-LEARNING-DOMAIN.md section 11 |
| OD-LEARN-04 | Course completion condition | OPEN | P4-09 | docs/06-LEARNING-DOMAIN.md section 11 |
| OD-LEARN-05 | Score calculation rules | OPEN | P4-08 | docs/06-LEARNING-DOMAIN.md section 11 |
| OD-LEARN-06 | Reattempt policy | OPEN | P4-08 | docs/06-LEARNING-DOMAIN.md section 11 |
| OD-LEARN-07 | Exercise types included in the initial scope, with answer format and grading strategy per type | APPROVED | ~~P3-09, P4-07~~ | docs/06-LEARNING-DOMAIN.md section 9; resolved by DEC-026 (MULTIPLE_CHOICE, FILL_IN_BLANK, TRUE_FALSE, 2026-12-23) |
| OD-LEARN-08 | Detailed lesson versioning strategy | APPROVED | ~~P3-11~~ | docs/03-DATABASE-DESIGN.md section 7; resolved by DEC-028 (immutable `lesson_versions` snapshots per publication, 2026-12-23) |

## 6. Data and Database

| ID | Decision required | Status | Blocks | Source |
|---|---|---|---|---|
| OD-DATA-01 | ORM or query layer selection | APPROVED | ~~P1-06~~ | docs/03-DATABASE-DESIGN.md section 7; resolved by DEC-007 (Prisma, 2026-12-14) |
| OD-DATA-02 | Primary key strategy (UUID or another approach) | APPROVED | ~~P2-01~~ | docs/03-DATABASE-DESIGN.md section 7; resolved by DEC-008 (UUID, 2026-12-14) |
| OD-DATA-03 | Soft-delete policy per entity | APPROVED | ~~P2-01~~ | docs/03-DATABASE-DESIGN.md section 7; resolved by DEC-015 (users and learning content only, 2026-12-16) |
| OD-DATA-04 | Exercise question type model | APPROVED | ~~P3-09~~ | docs/03-DATABASE-DESIGN.md section 7; resolved by DEC-026 (single-question exercise with jsonb options/answer, 2026-12-23) |
| OD-DATA-05 | Data retention and deletion policy | OPEN | P8-04, P7-03 | docs/03-DATABASE-DESIGN.md section 7 |
| OD-DATA-06 | Database naming convention (single convention applied consistently) | APPROVED | ~~P2-02~~ | docs/14-CODING-STANDARDS.md section 6; resolved by DEC-015 (snake_case via Prisma @@map/@map, 2026-12-16) |

## 7. Content and Localization

| ID | Decision required | Status | Blocks | Source |
|---|---|---|---|---|
| OD-CONT-01 | HSK framework version | APPROVED | ~~P3-02~~ | PRD.md section 4; resolved by DEC-023 (HSK 2.0, levels 1–6, 2026-12-17) |
| OD-CONT-02 | Audio, TTS and STT providers | OPEN | P3-06 | PRD.md section 11, PLAN.md section 12 |
| OD-CONT-03 | Object storage and CDN for lesson media | OPEN | P3-06, P8-01 | PRD.md section 11, PLAN.md section 12, docs/18-DEPLOYMENT-DESIGN.md section 9 |

## 8. API and Authorization

| ID | Decision required | Status | Blocks | Source |
|---|---|---|---|---|
| OD-API-01 | Final success and error response envelope | APPROVED | ~~P1-06~~ | docs/04-API-SPECIFICATION.md section 2; resolved by DEC-012 (`{ success, data, error, meta }`, 2026-12-14) |
| OD-API-02 | Final error code list | APPROVED | ~~P1-06~~ | docs/15-ERROR-HANDLING-LOGGING.md section 2; resolved by DEC-013 (14 codes, 2026-12-14) |
| OD-API-03 | Pagination defaults and maximum limit | APPROVED | ~~P1-06~~ | docs/04-API-SPECIFICATION.md section 4; resolved by DEC-014 (page/pageSize, default 20, max 100, 2026-12-14) |
| OD-AUTH-01 | Final role set and role assignment model | APPROVED | ~~P2-09~~ | docs/05-AUTHORIZATION-RBAC.md section 2; resolved by DEC-016 (5 roles, `user_roles` join table, 2026-12-16) |
| OD-AUTH-02 | Final permission identifiers | APPROVED | ~~P2-09~~ | docs/05-AUTHORIZATION-RBAC.md section 3; resolved by DEC-017 (26 identifiers, 2026-12-16) |
| OD-AUTH-03 | Session design: identifier, refresh token storage, rotation, reuse detection, revocation, device visibility | APPROVED | ~~P2-01, P2-06, P2-07~~ | docs/05-AUTHORIZATION-RBAC.md section 5; resolved by DEC-018 (hashed opaque tokens, families, rotation, 5 devices, 2026-12-16) |
| OD-AUTH-04 | Approved password hashing algorithm | APPROVED | ~~P2-02~~ | AGENTS.md section 3.6, docs/11-SECURITY.md section 3; resolved by DEC-009 (Argon2id, 2026-12-14) |

## 9. AI Service

| ID | Decision required | Status | Blocks | Source |
|---|---|---|---|---|
| OD-AI-01 | AI provider and model | APPROVED | ~~P5-01, P5-03~~ | PRD.md section 11, PLAN.md section 12; provider resolved by DEC-010 (OpenRouter, 2026-12-14). Model selection remains configuration (`AI_DEFAULT_MODEL`) |
| OD-AI-02 | AI use cases included in the MVP, each with its own input/output contract | OPEN | P5-01, P5-09 | PRD.md section 5.6, docs/08-AI-SERVICE-DESIGN.md section 4 |
| OD-AI-03 | AI usage unit for quota accounting | OPEN | P5-05, P5-06 | docs/08-AI-SERVICE-DESIGN.md section 7 |
| OD-AI-04 | Quota value per plan and plan mapping | OPEN | P5-06 | PRD.md section 11, docs/08-AI-SERVICE-DESIGN.md section 7 |
| OD-AI-05 | Quota reset period | OPEN | P5-06 | docs/08-AI-SERVICE-DESIGN.md section 7 |
| OD-AI-06 | Over-quota behavior | OPEN | P5-06 | docs/08-AI-SERVICE-DESIGN.md section 7 |
| OD-AI-07 | Retry charging policy | OPEN | P5-06 | docs/08-AI-SERVICE-DESIGN.md section 7 |
| OD-AI-08 | Failed-request charging policy | OPEN | P5-06 | docs/08-AI-SERVICE-DESIGN.md section 7 |
| OD-AI-09 | Provider cost monitoring approach | OPEN | P5-07 | docs/08-AI-SERVICE-DESIGN.md section 7 |
| OD-AI-10 | Timeouts, retryable error classes, maximum retry count, rate limits, fallback and circuit-breaking strategy | OPEN | P5-08 | docs/08-AI-SERVICE-DESIGN.md section 8 |
| OD-AI-11 | Provider data retention expectations and minimization rules | OPEN | P5-01 | docs/08-AI-SERVICE-DESIGN.md section 6 |

## 10. Billing and Payment

| ID | Decision required | Status | Blocks | Source |
|---|---|---|---|---|
| OD-PAY-01 | Subscription pricing and billing periods | OPEN | P6-01, P6-03 | PRD.md section 11, PLAN.md section 12 |
| OD-PAY-02 | VNPay merchant configuration and credentials | OPEN | P6-05 | PRD.md section 11, PLAN.md section 12, docs/09-PAYMENT-VNPAY.md section 10 |
| OD-PAY-03 | VNPay sandbox and production URLs | OPEN | P6-05 | docs/09-PAYMENT-VNPAY.md section 10 |
| OD-PAY-04 | Subscription duration | OPEN | P6-02, P6-08 | docs/09-PAYMENT-VNPAY.md section 10 |
| OD-PAY-05 | Renewal policy and behavior | OPEN | P6-08 | PRD.md section 11, PLAN.md section 12, docs/09-PAYMENT-VNPAY.md section 10 |
| OD-PAY-06 | Refund policy | OPEN | P6-01 | PRD.md section 11, PLAN.md section 12, docs/09-PAYMENT-VNPAY.md section 10 |
| OD-PAY-07 | Cancellation policy | OPEN | P6-01 | docs/09-PAYMENT-VNPAY.md section 10 |
| OD-PAY-08 | Invoice requirements | OPEN | P6-09 | PRD.md section 11 |
| OD-PAY-09 | Explicit order and payment states | OPEN | P6-02, P6-04 | docs/09-PAYMENT-VNPAY.md section 6 |

## 11. Platform and Infrastructure

| ID | Decision required | Status | Blocks | Source |
|---|---|---|---|---|
| OD-PLAT-01 | Package manager and tooling decisions | APPROVED | ~~P1-02~~ | README.md section Development; resolved by DEC-011 (pnpm 9, Node 20+, ESLint 8 legacy config, Prettier 3, 2026-12-14) |
| OD-PLAT-02 | Exact package versions to pin and compatibility policy | APPROVED | ~~P1-02, P1-03~~ | ARCHITECTURE.md section 4; resolved by DEC-011 (pinned ranges, major upgrades require approval, 2026-12-14) |
| OD-PLAT-03 | Hosting provider | OPEN | P8-01 | PRD.md section 11, PLAN.md section 12, docs/18-DEPLOYMENT-DESIGN.md section 9 |
| OD-PLAT-04 | Domain and TLS management | OPEN | P8-03 | docs/18-DEPLOYMENT-DESIGN.md section 9 |
| OD-PLAT-05 | Expected traffic and infrastructure budget | OPEN | P8-01 | PRD.md section 11, PLAN.md section 12, docs/18-DEPLOYMENT-DESIGN.md section 9 |
| OD-PLAT-06 | Managed or self-hosted PostgreSQL | OPEN | P8-01 | docs/18-DEPLOYMENT-DESIGN.md section 9 |
| OD-PLAT-07 | Managed or self-hosted Redis | OPEN | P8-01 | docs/18-DEPLOYMENT-DESIGN.md section 9 |
| OD-PLAT-08 | Backup provider and restoration verification | OPEN | P8-04 | docs/18-DEPLOYMENT-DESIGN.md section 9 |
| OD-PLAT-09 | Monitoring provider | OPEN | P8-05 | docs/18-DEPLOYMENT-DESIGN.md section 9 |

## 12. Resolution Process

To resolve an entry:

1. Identify the owner decision required and its impact on architecture, schema, API, security, payment or cost.
2. Write the proposal in the source document listed in the Source column, including options and consequences.
3. Obtain explicit owner approval.
4. Record the outcome in docs/16-DECISION-LOG.md when the decision affects long-term product or technical direction.
5. Update the source document, then update this register: set the status to APPROVED and record the decision reference and date in the Source column.
6. Update PLAN.md if the decision unblocks or changes a task.

Do not mark an entry APPROVED without an owner approval record.

