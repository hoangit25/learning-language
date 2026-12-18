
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

## 8. Grammar

A grammar record may include:
- Grammar point.
- Explanation.
- Formation or structure.
- Usage.
- Example sentences.
- Common mistakes.
- Related exercises.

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

## 11. Progress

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
