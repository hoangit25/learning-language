
# Project Overview — Polyglot Academy

## 1. Purpose

This document provides a concise entry point for developers and AI agents.

Read this document first when onboarding to the project, then read AGENTS.md, PRD.md and ARCHITECTURE.md.

## 2. Product

Polyglot Academy is a multilingual academic learning platform for Vietnamese learners.

Initial languages:
- English
- Japanese
- Mandarin Chinese
- Korean

## 3. Applications

| Application | Responsibility |
|---|---|
| Learner Web | Student-facing learning experience |
| Admin Web | Content and system administration |
| NestJS API | Business logic and system authority |
| FastAPI AI Service | External AI integration |

## 4. Main Domains

- Identity and access.
- Language and learning frameworks.
- Course and curriculum.
- Content authoring and review.
- Exercises and assessments.
- Enrollment and progress.
- AI learning assistance.
- Subscription and payment.
- Audit and operations.

## 5. Technology

See ARCHITECTURE.md for the approved technology baseline.

## 6. Important Rules

- PostgreSQL is the source of truth.
- NestJS owns business rules.
- FastAPI is an AI adapter, not a second backend.
- Payment must be verified server-side.
- AI output must not be automatically published.
- No architecture expansion without owner approval.

## 7. Development Workflow

Follow AGENTS.md and the task workflow in PLAN.md.

## 8. Current Project Status

The current phase is Phase 0 until the owner approves the documentation baseline.
