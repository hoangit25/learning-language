import { validateExerciseContent } from './exercise-content';

describe('validateExerciseContent', () => {
  it('accepts MULTIPLE_CHOICE with a valid option reference', () => {
    const result = validateExerciseContent(
      'MULTIPLE_CHOICE',
      [
        { id: 'a', text: 'Hello', extra: 'dropped' },
        { id: 'b', text: 'Goodbye' },
      ],
      { optionId: 'b' }
    );

    expect(result.errors).toEqual([]);
    expect(result.content).toEqual({
      options: [
        { id: 'a', text: 'Hello' },
        { id: 'b', text: 'Goodbye' },
      ],
      correctAnswer: { optionId: 'b' },
    });
  });

  it('rejects option ranges, duplicate ids and unknown option references', () => {
    let result = validateExerciseContent('MULTIPLE_CHOICE', [{ id: 'a', text: 'One' }], {
      optionId: 'a',
    });
    expect(result.errors[0].field).toBe('options');

    result = validateExerciseContent(
      'MULTIPLE_CHOICE',
      [
        { id: 'a', text: 'One' },
        { id: 'a', text: 'Two' },
      ],
      { optionId: 'a' }
    );
    expect(result.errors.map((error) => error.field)).toContain('options[1].id');

    result = validateExerciseContent(
      'MULTIPLE_CHOICE',
      [
        { id: 'a', text: 'One' },
        { id: 'b', text: 'Two' },
      ],
      { optionId: 'z' }
    );
    expect(result.errors.map((error) => error.field)).toContain('correctAnswer.optionId');
  });

  it('accepts TRUE_FALSE without options and rejects options or non-boolean answers', () => {
    expect(validateExerciseContent('TRUE_FALSE', null, { value: true }).content).toEqual({
      options: null,
      correctAnswer: { value: true },
    });

    let result = validateExerciseContent('TRUE_FALSE', [{ id: 'a' }], { value: true });
    expect(result.errors[0].field).toBe('options');

    result = validateExerciseContent('TRUE_FALSE', undefined, { value: 'true' });
    expect(result.errors[0].field).toBe('correctAnswer.value');
  });

  it('accepts FILL_IN_BLANK answers and trims them', () => {
    const result = validateExerciseContent('FILL_IN_BLANK', null, {
      answers: ['  hello ', 'hi'],
    });

    expect(result.errors).toEqual([]);
    expect(result.content).toEqual({
      options: null,
      correctAnswer: { answers: ['hello', 'hi'] },
    });
  });

  it('rejects empty or out-of-range FILL_IN_BLANK answers', () => {
    let result = validateExerciseContent('FILL_IN_BLANK', null, { answers: [] });
    expect(result.errors[0].field).toBe('correctAnswer.answers');

    result = validateExerciseContent('FILL_IN_BLANK', null, { answers: ['   '] });
    expect(result.errors[0].field).toBe('correctAnswer.answers[0]');
  });

  it('rejects unsupported types', () => {
    const result = validateExerciseContent('WRITING', null, {});

    expect(result.content).toBeNull();
    expect(result.errors[0].field).toBe('type');
  });
});
