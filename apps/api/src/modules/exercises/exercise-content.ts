import type { Prisma } from '@prisma/client';

import type { FieldError } from '../../common/http/error-codes';

export const EXERCISE_TYPES = ['MULTIPLE_CHOICE', 'FILL_IN_BLANK', 'TRUE_FALSE'] as const;

export type MvpExerciseType = (typeof EXERCISE_TYPES)[number];

export interface ValidatedExerciseContent {
  options: Prisma.InputJsonValue | null;
  correctAnswer: Prisma.InputJsonValue;
}

const MIN_OPTIONS = 2;
const MAX_OPTIONS = 10;
const ID_MAX = 50;
const OPTION_TEXT_MAX = 500;
const MAX_ANSWERS = 10;
const ANSWER_MAX = 200;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Single validator for the approved MVP exercise formats (DEC-026):
 * MULTIPLE_CHOICE (`options` 2–10 `{ id, text }`, answer `{ optionId }`),
 * TRUE_FALSE (no options, answer `{ value: boolean }`) and
 * FILL_IN_BLANK (no options, answer `{ answers: string[] }` 1–10).
 */
export function validateExerciseContent(
  type: string,
  options: unknown,
  correctAnswer: unknown
): { content: ValidatedExerciseContent | null; errors: FieldError[] } {
  const errors: FieldError[] = [];

  if (!EXERCISE_TYPES.includes(type as MvpExerciseType)) {
    return {
      content: null,
      errors: [{ field: 'type', message: 'Loại bài tập không được hỗ trợ trong MVP' }],
    };
  }

  if (type === 'MULTIPLE_CHOICE') {
    const optionIds = new Set<string>();

    if (!Array.isArray(options) || options.length < MIN_OPTIONS || options.length > MAX_OPTIONS) {
      errors.push({
        field: 'options',
        message: `Cần ${MIN_OPTIONS}–${MAX_OPTIONS} lựa chọn`,
      });
    } else {
      options.forEach((option, index) => {
        const field = `options[${index}]`;

        if (!isRecord(option)) {
          errors.push({ field, message: 'Lựa chọn phải là object' });
          return;
        }

        if (
          typeof option.id !== 'string' ||
          option.id.trim().length === 0 ||
          option.id.length > ID_MAX
        ) {
          errors.push({ field: `${field}.id`, message: `id phải là chuỗi 1–${ID_MAX} ký tự` });
        } else if (optionIds.has(option.id)) {
          errors.push({ field: `${field}.id`, message: 'id lựa chọn bị trùng' });
        } else {
          optionIds.add(option.id);
        }

        if (
          typeof option.text !== 'string' ||
          option.text.trim().length === 0 ||
          option.text.length > OPTION_TEXT_MAX
        ) {
          errors.push({
            field: `${field}.text`,
            message: `Nội dung lựa chọn phải là chuỗi 1–${OPTION_TEXT_MAX} ký tự`,
          });
        }
      });
    }

    const optionId = isRecord(correctAnswer) ? correctAnswer.optionId : undefined;

    if (typeof optionId !== 'string' || optionId.trim().length === 0) {
      errors.push({
        field: 'correctAnswer.optionId',
        message: 'correctAnswer phải là { optionId }',
      });
    } else if (optionIds.size > 0 && !optionIds.has(optionId)) {
      errors.push({
        field: 'correctAnswer.optionId',
        message: 'optionId không nằm trong danh sách lựa chọn',
      });
    }

    if (errors.length > 0) {
      return { content: null, errors };
    }

    return {
      content: {
        options: (options as Array<{ id: string; text: string }>).map((option) => ({
          id: option.id,
          text: option.text,
        })),
        correctAnswer: { optionId: optionId as string },
      },
      errors: [],
    };
  }

  if (options !== undefined && options !== null) {
    errors.push({ field: 'options', message: `Loại ${type} không có options` });
  }

  if (type === 'TRUE_FALSE') {
    const value = isRecord(correctAnswer) ? correctAnswer.value : undefined;

    if (typeof value !== 'boolean') {
      errors.push({
        field: 'correctAnswer.value',
        message: 'correctAnswer phải là { value: boolean }',
      });
    }

    return errors.length > 0
      ? { content: null, errors }
      : { content: { options: null, correctAnswer: { value: value as boolean } }, errors: [] };
  }

  const answers = isRecord(correctAnswer) ? correctAnswer.answers : undefined;

  if (!Array.isArray(answers) || answers.length === 0 || answers.length > MAX_ANSWERS) {
    errors.push({
      field: 'correctAnswer.answers',
      message: `Cần 1–${MAX_ANSWERS} đáp án được chấp nhận`,
    });
  } else {
    answers.forEach((answer, index) => {
      if (typeof answer !== 'string' || answer.trim().length === 0 || answer.length > ANSWER_MAX) {
        errors.push({
          field: `correctAnswer.answers[${index}]`,
          message: `Đáp án phải là chuỗi 1–${ANSWER_MAX} ký tự`,
        });
      }
    });
  }

  if (errors.length > 0) {
    return { content: null, errors };
  }

  return {
    content: {
      options: null,
      correctAnswer: { answers: (answers as string[]).map((answer) => answer.trim()) },
    },
    errors: [],
  };
}
