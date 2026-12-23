import { validateLessonBlocks } from './lesson-blocks';

describe('validateLessonBlocks', () => {
  it('accepts every approved block type and normalises them', () => {
    const result = validateLessonBlocks([
      { type: 'heading', text: 'Greetings' },
      { type: 'paragraph', text: 'Xin chào **bạn**' },
      { type: 'list', ordered: true, items: ['one', 'two'], extra: 'dropped' },
      { type: 'image', url: 'https://cdn.example.com/a.png', alt: 'A picture' },
      { type: 'audio', url: 'https://cdn.example.com/a.mp3', title: 'Listen' },
      { type: 'note', text: 'Remember this' },
    ]);

    expect(result.errors).toEqual([]);
    expect(result.blocks).toHaveLength(6);
    expect(result.blocks[2]).toEqual({ type: 'list', ordered: true, items: ['one', 'two'] });
  });

  it('rejects a non-array payload and an empty array', () => {
    expect(validateLessonBlocks('nope').errors[0].field).toBe('contentBlocks');
    expect(validateLessonBlocks([]).errors[0].field).toBe('contentBlocks');
  });

  it('rejects unknown block types and missing text', () => {
    const result = validateLessonBlocks([
      { type: 'video', url: 'https://example.com/v.mp4' },
      { type: 'paragraph' },
      { type: 'paragraph', text: '   ' },
    ]);

    expect(result.blocks).toHaveLength(0);
    expect(result.errors.map((error) => error.field)).toEqual(
      expect.arrayContaining([
        'contentBlocks[0].type',
        'contentBlocks[1].text',
        'contentBlocks[2].text',
      ])
    );
  });

  it('rejects invalid list items', () => {
    const result = validateLessonBlocks([
      { type: 'list', items: [] },
      { type: 'list', items: ['ok', 42] },
      { type: 'list', items: ['x'.repeat(501)] },
    ]);

    expect(result.errors.map((error) => error.field)).toEqual(
      expect.arrayContaining(['contentBlocks[0].items', 'contentBlocks[1].items[1]'])
    );
  });

  it('rejects non-http URLs and over-long metadata', () => {
    const result = validateLessonBlocks([
      { type: 'image', url: 'ftp://example.com/a.png' },
      { type: 'audio', url: 'not-a-url' },
      { type: 'image', url: 'https://example.com/a.png', alt: 'x'.repeat(301) },
    ]);

    expect(result.errors.map((error) => error.field)).toEqual(
      expect.arrayContaining([
        'contentBlocks[0].url',
        'contentBlocks[1].url',
        'contentBlocks[2].alt',
      ])
    );
  });

  it('rejects more than 100 blocks', () => {
    const blocks = Array.from({ length: 101 }, () => ({ type: 'paragraph', text: 'x' }));
    const result = validateLessonBlocks(blocks);

    expect(result.errors[0].field).toBe('contentBlocks');
  });
});
