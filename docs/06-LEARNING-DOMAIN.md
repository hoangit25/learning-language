
# Learning Domain Specification

## 1. Learning Hierarchy

Proposed hierarchy:

```text
Language
  └── Learning Framework
       └── Framework Version
            └── Level
                 └── Course
                      └── Course Module
                           └── Lesson
                                ├── Vocabulary
                                ├── Grammar
                                ├── Learning Materials
                                └── Exercises
```

A course may use a framework level but must not assume all languages use the same framework.

## 2. Language

Represents a language offered by the platform.

Examples:
- English
- Japanese
- Mandarin Chinese
- Korean

## 3. Learning Framework

Represents a learning or proficiency framework.

Examples:
- CEFR
- JLPT
- HSK
- TOPIK

Frameworks must support versions.

Approved initial catalogue (DEC-023 for HSK):
- English — CEFR `2020`: A1–C2.
- Japanese — JLPT `2010`: N5–N1.
- Chinese — HSK `2.0`: HSK 1–HSK 6.
- Korean — TOPIK `2014`: TOPIK 1–TOPIK 6.

Levels never appear without their framework version, so a new standard becomes a new version instead of
overwriting existing levels.

## 4. Course

A course should define:
- Title.
- Description.
- Language.
- Framework and level, if applicable.
- Learning objectives.
- Prerequisites.
- Estimated duration.
- Publication status.
- Cover image.
- Course ordering.

## 5. Course Module

Groups related lessons within a course.

A module should define:
- Title.
- Description.
- Position.
- Publication state.

## 6. Lesson

A lesson should support:
- Title.
- Learning objectives.
- Structured content blocks.
- Vocabulary references.
- Grammar references.
- Audio and media references.
- Exercise references.
- Estimated study time.
- Version information.

The exact block format must be designed before implementation.
Approved format v1 (DEC-025): `content_blocks` is a JSON array of at most 100 blocks; text fields contain
Markdown for inline formatting only.

| Block | Fields | Rules |
|---|---|---|
| `heading` | `text` | 1–10,000 characters |
| `paragraph` | `text` | 1–10,000 characters |
| `note` | `text` | 1–10,000 characters |
| `list` | `items`, optional `ordered` | 1–20 items of 1–500 characters |
| `image` | `url`, optional `alt` | absolute http(s) URL ≤500; alt ≤300 |
| `audio` | `url`, optional `title` | absolute http(s) URL ≤500; title ≤300 |

`content_version` records the block version (starts at 1); new block types or structural changes require
a new version instead of changing v1 semantics. Media hosting is OD-CONT-03; exercise content is never
embedded in lesson blocks (exercises are separate entities).

## 7. Vocabulary

A vocabulary record may include:
- Original term.
- Reading or pronunciation.
- Meaning.
- Part of speech.
- Example sentence.
- Translation.
- Audio reference.
- Tags.
- Language reference.

Do not assume every language uses the same writing or pronunciation fields.

### 7.1 Lesson vocabulary (P4-05)

A lesson exposes an ordered study list made of `lesson_vocabulary` links (docs/03 section 21):

- A link can be created or removed only while the course is `DRAFT` (DEC-024); the entry must be active
  and belong to the language of the course.
- The learner list is gated by the same rules as the lesson body (section 11.1): published lesson,
  module and course, plus an enrollment that grants `full` (DEC-029).
- Inactive entries are hidden, and the list is ordered by the link `display_order` then the term.
- The list serves the live vocabulary row, like exercises. DEC-028 snapshots the lesson body only, so
  an edit to an entry changes the list for learners who already started the lesson; freezing it per
  publication would need a new decision.
- Spaced repetition and per-learner review scheduling are not part of the initial scope.


## 8. Grammar

A grammar record may include:
- Grammar point.
- Explanation.
- Formation or structure.
- Usage.
- Example sentences.
- Common mistakes.
- Related exercises.

### 8.1 Lesson grammar (P4-06)

A lesson exposes an ordered grammar list made of `lesson_grammar` links (docs/03 section 22):

- A link can be created or removed only while the course is `DRAFT` (DEC-024); the point must be active
  and belong to the language of the course.
- The learner list is gated by the same rules as the lesson body (section 11.1) and is ordered by the
  link `display_order` then the title.
- Inactive points are hidden, and the list serves the live `grammar_points` row, exactly like
  vocabulary and exercises (DEC-028 snapshots the lesson body only).
- Common-mistake authoring exists on the grammar point itself; per-lesson notes are not part of the
  initial scope.


## 9. Exercises

Initial exercise types to evaluate:
- Multiple choice.
- True/false.
- Fill in the blank.
- Matching.
- Ordering.
- Short answer.
- Listening comprehension.
- Reading comprehension.
- Writing response.

Do not implement all types in one task.

Each type needs a defined answer format and grading strategy.

Approved for MVP (DEC-026): only `MULTIPLE_CHOICE`, `FILL_IN_BLANK` and `TRUE_FALSE` are implemented.
One exercise is one question (no separate question table); multi-question exercises can later group
exercises without rewriting attempts. Answer formats: multiple choice `{ options: [{ id, text }],
correctAnswer: { optionId } }`, true/false `{ correctAnswer: { value } }`, fill in the blank
`{ correctAnswer: { answers: string[] } }`. Matching, ordering, short answer, listening, reading and
writing are deferred.

## 10. Assessment

An assessment attempt should preserve:
- Learner.
- Assessment version.
- Started time.
- Submitted time.
- Submitted answers.
- Evaluation result.
- Scoring details.

Do not expose correct answers before submission.

## 11. Enrollment

Approved by DEC-029 (resolves OD-PROD-02).

- A learner can enroll in any `PUBLISHED` course; `ARCHIVED` refuses new enrollments, and
  unpublished statuses are indistinguishable from unknown ids.
- One enrollment per learner and course; repeating the call is idempotent.
- The enrollment reports the access it grants: `full` for free courses, `payment_required` for paid
  courses until Phase 6 verifies a subscription. The learner client can never upgrade that value.
- Archiving keeps existing enrollments usable (DEC-024) and does not delete enrollment history.
- Recommendation/progress fields stay empty until progress tracking (P4-09) defines them.

### 11.1 Lesson delivery (P4-04)

The learner lesson player follows the same rules as enrollment and adds the snapshot rule (DEC-028):

- A lesson is readable only when the lesson, its module and its course are published and the course is
  `PUBLISHED` or `ARCHIVED`; every other case answers one `404` (no workflow state leaks).
- The caller needs an enrollment that is not `CANCELLED`, and the access it grants must be `full`.
  Paid courses answer `403` until Phase 6 verifies an entitlement; the same error code covers "not
  enrolled", so the client cannot probe enrollment state.
- Body content is read from the immutable `lesson_versions` snapshot of the lesson's current `version`;
  editing a published lesson never rewrites what an enrolled learner sees.
- Opening a lesson stamps `last_accessed_at` on the enrollment. It does **not** mark the lesson
  complete: completion conditions remain open (section 12, P4-09).
- Exercise answers are never included; they belong to the submission flow (P4-07).

## 12. Progress

Progress must have explicit calculation rules.

Do not assume that opening a lesson means completing it.

Define:
- Lesson completion condition.
- Exercise completion condition.
- Course completion condition.
- Score calculation.
- Reattempt policy.

These policies require owner approval before implementation.

The consolidated register is docs/17-OPEN-DECISIONS.md (OD-LEARN-*).
