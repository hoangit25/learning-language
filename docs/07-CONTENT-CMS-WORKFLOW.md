
# Content CMS and Review Workflow

## 1. Purpose

Manage educational content through a controlled authoring, review and publication process.

## 2. Content Roles

- Content Editor: creates and edits content.
- Content Reviewer: reviews submitted content.
- Admin: manages content operations according to permissions.
- Student: reads published content only.

## 3. Content Lifecycle

```text
DRAFT
  |
  v
IN_REVIEW
  |
  +------> REJECTED
  |            |
  |            v
  |          DRAFT
  |
  v
APPROVED
  |
  v
PUBLISHED
```

Additional states such as ARCHIVED may be introduced only after their semantics are defined.

ARCHIVED is approved by DEC-024: the course is hidden from the catalogue, new enrollments are refused,
and learners who enrolled before archiving keep full access and can continue learning. Archiving never
deletes content, achievements or enrollment history.

Rejection is not a stored state (DEC-027): a rejected course returns to `DRAFT` and the rejection is
recorded in `content_reviews` with a required comment. Only the course author may submit for review, and a
reviewer who is also the author is refused.

Only DRAFT courses accept author edits; review and publication transitions are separate operations
(P3-10/P3-11).

Publication is implemented by P3-11 (DEC-028): it requires `content.publish`, only accepts `APPROVED`
courses and runs as one transaction that flips the course to `PUBLISHED`, flags every module, lesson and
exercise as published, snapshots each lesson into `lesson_versions` and appends a `publication_history`
row. Published content is frozen for authors, and learners always read the immutable snapshot of the
version they started, so later edits can never rewrite history.

## 4. Rules

- Draft content is private to authorized staff.
- Submitted content is read-only for the review process unless returned for revision.
- Rejection must include a reason.
- Review actions must record reviewer and timestamp.
- Authors cannot approve their own content by default.
- Only approved content may be published.
- Published versions must remain traceable.
- Editing published content must not silently alter historical learner attempts.

## 5. Review Record

A review record should identify:
- Content type.
- Content identifier.
- Submitted version.
- Author.
- Reviewer.
- Decision.
- Comment.
- Timestamp.

## 6. Publication

Publication must:
- Verify approved state.
- Verify required content fields.
- Record published version.
- Record actor and timestamp.
- Prevent unauthorized publication.

## 7. Tests

Test:
- Editor creates draft.
- Editor submits draft.
- Unauthorized user cannot review.
- Author cannot approve own content.
- Reviewer rejects content.
- Editor revises rejected content.
- Reviewer approves content.
- Authorized publisher publishes approved content.
- Learner cannot retrieve draft content.
