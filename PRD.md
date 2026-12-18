
# PRD — Polyglot Academy

Version: 1.0
Status: Baseline proposal — requires owner review

## 1. Product Overview

Polyglot Academy is an academic-style online language learning platform for Vietnamese learners.

The platform provides structured learning paths, lessons, vocabulary, grammar, exercises, assessments, progress tracking and AI-assisted learning.

The platform initially supports:
- English
- Japanese
- Mandarin Chinese
- Korean

The product must support future expansion to additional languages without redesigning the entire system.

## 2. Product Goals

1. Provide structured and measurable language learning.
2. Organize courses by language, level, topic and learning objective.
3. Support multiple exercise types.
4. Track learner progress and assessment results.
5. Provide AI-assisted explanations and practice.
6. Allow editors and reviewers to manage educational content.
7. Support paid plans and VNPay payments.
8. Provide a secure and maintainable administration system.

## 3. Target Users

### Guest
- Browse public information.
- Browse published courses and learning paths.
- View pricing and plan information.
- Register and log in.

### Student
- Manage profile.
- Browse and enroll in eligible courses.
- Study published lessons.
- Practice vocabulary and grammar.
- Complete exercises and assessments.
- View learning progress and history.
- Use AI features according to plan entitlements.
- Manage subscription and payment history.

### Content Editor
- Create and edit learning content.
- Organize courses, modules and lessons.
- Submit content for review.
- View review feedback.

### Content Reviewer
- Review submitted content.
- Approve or reject content.
- Provide review comments.
- Cannot approve their own content by default.

### Admin
- Manage users within granted permissions.
- Manage courses and content workflow.
- Manage plans and operational records.
- View payment, subscription and AI usage information.
- Review audit logs.

### Super Admin
- Manage system-level configuration.
- Manage roles and permissions.
- Manage administrative access.
- Perform explicitly authorized system operations.

## 4. Learning Frameworks

The platform must not hardcode learning levels as fixed application logic.

Learning frameworks must be configurable and versionable.

Initial framework examples:

### English
- CEFR A1
- CEFR A2
- CEFR B1
- CEFR B2
- CEFR C1
- CEFR C2

### Japanese
- JLPT N5
- JLPT N4
- JLPT N3
- JLPT N2
- JLPT N1

### Mandarin Chinese
- HSK levels.
- HSK framework version must be recorded because the framework can change.

Approved: HSK 2.0 with six levels (HSK 1–6), recorded as framework version `2.0` (DEC-023). A future
HSK 3.0 version can be added as a new framework version without changing existing courses.

### Korean
- TOPIK I
- TOPIK II
- TOPIK levels 1–6.

Do not assume that level names from different languages are directly equivalent.

## 5. Core Student Features

### 5.1 Account
- Registration.
- Login.
- Logout.
- Session management.
- Password recovery.
- Profile management.

### 5.2 Course Discovery
- Browse languages.
- Browse levels.
- Browse categories.
- Search and filter courses.
- View course detail.
- View prerequisites and learning objectives.

### 5.3 Enrollment
- Enroll in eligible courses.
- Check access entitlement.
- View enrolled courses.
- Track enrollment status.

### 5.4 Learning
- View course modules.
- Open lessons.
- Read lesson content.
- View vocabulary and grammar.
- Listen to audio.
- Complete exercises.
- Submit assessments.
- Review permitted explanations and results.

### 5.5 Progress
- Record lesson completion.
- Record exercise attempts.
- Track assessment results.
- Display learning history.
- Calculate progress using documented rules.

### 5.6 AI Learning Assistant
Possible features:
- Explain grammar.
- Explain vocabulary.
- Answer learning questions.
- Generate additional practice.
- Give writing feedback.
- Provide guided conversation practice.

AI features must be subject to:
- Authentication.
- Entitlement checks.
- Usage quotas.
- Rate limits.
- Provider cost controls.
- Data privacy rules.

The exact AI provider, models and quota values are open decisions.

## 6. Administration Features

### 6.1 User Management
- Search users.
- View user details.
- Update permitted user status.
- Assign roles according to permission rules.
- Review user activity where authorized.

### 6.2 Curriculum Management
- Manage languages.
- Manage frameworks and levels.
- Manage categories.
- Manage courses.
- Manage modules.
- Manage lessons.
- Manage vocabulary and grammar.
- Manage exercises and assessments.

### 6.3 Content Review
Content lifecycle:

DRAFT -> IN_REVIEW -> APPROVED -> PUBLISHED

Rejected content returns to an editable state.

The exact transition rules must be defined in the CMS workflow specification.

### 6.4 Commercial Management
- Manage plans.
- View orders.
- View payment transactions.
- View subscriptions.
- View AI usage.
- Review operational audit records.

## 7. Business Rules

1. Learners can access published content only.
2. Enrollment and subscription rules determine access.
3. Authors cannot approve their own content by default.
4. Assessment answer keys must not be exposed before submission.
5. Historical attempts must preserve the content version used.
6. Subscription activation requires verified payment processing.
7. Payment callbacks must be idempotent.
8. AI usage must be checked server-side.
9. Frontend data cannot grant roles, permissions or entitlements.
10. All monetary values are integer VND.
11. All stored timestamps use UTC.
12. Content must support Unicode and CJK characters.

## 8. MVP Scope

The MVP should prioritize:

1. Project foundation.
2. Authentication and authorization.
3. Language and learning framework management.
4. Course and lesson CMS.
5. Content review and publishing.
6. Student course discovery.
7. Lesson learning experience.
8. Vocabulary and exercise functionality.
9. Progress tracking.
10. AI assistant with controlled quota.
11. Subscription plans.
12. VNPay payment integration.
13. Administration and audit capabilities.
14. Testing and production deployment.

The exact MVP release boundary must be approved before implementation.

## 9. Out of Scope for Initial MVP

Unless separately approved:

- Native Android/iOS applications.
- Live video classrooms.
- Social networking feed.
- Public creator marketplace.
- Offline-first synchronization.
- Self-hosted large language models.
- Automatic AI publication of course content.
- Premature microservices architecture.
- Kafka or RabbitMQ.
- Complex recommendation engine.
- Unverified automated grading for high-stakes examinations.

## 10. Non-Functional Requirements

### Security
- Server-side authentication and authorization.
- Input validation.
- Secure secret management.
- Payment signature verification.
- Audit logging for sensitive administrative actions.

### Reliability
- Predictable error handling.
- Database transaction integrity.
- Idempotent payment processing.
- Health checks.
- Backup and recovery plan.

### Performance
- Pagination for large collections.
- Database indexes for common queries.
- Redis caching where justified.
- Avoid unnecessary frontend requests.
- Set timeouts for external providers.

### Accessibility and Internationalization
- Support Vietnamese UI initially.
- Support English and CJK learning content.
- Use Unicode-safe database and frontend handling.
- Avoid assumptions that text is ASCII or left-to-right only.

### Maintainability
- Modular backend architecture.
- Shared frontend types where appropriate.
- Automated tests.
- Versioned API.
- Database migrations.
- Documentation maintained with implementation.

## 11. Open Product Decisions

These require owner approval before implementation:

- ~~AI provider and model.~~ Resolved by DEC-010 (OpenRouter); the model remains configuration.
- AI pricing and quota by plan.
- Subscription pricing and billing periods.
- VNPay merchant configuration.
- Refund and cancellation policies.
- Renewal policy.
- Invoice requirements.
- HSK framework version.
- Audio, TTS and STT providers.
- Object storage and CDN.
- Hosting, domain, budget and expected traffic.
- Course access rules for free and paid users.

Do not invent these values.

The consolidated register of open decisions, with IDs and blocking tasks, is docs/17-OPEN-DECISIONS.md. Resolving any item still requires updating this PRD.
