import type { FieldError } from '../../common/http/error-codes';

export const LESSON_BLOCK_TYPES = [
  'heading',
  'paragraph',
  'list',
  'image',
  'audio',
  'note',
] as const;

export type LessonBlockType = (typeof LESSON_BLOCK_TYPES)[number];

export interface LessonBlock {
  type: LessonBlockType;
  text?: string;
  items?: string[];
  ordered?: boolean;
  url?: string;
  alt?: string;
  title?: string;
}

const MAX_BLOCKS = 100;
const MAX_TEXT = 10_000;
const MAX_ITEMS = 20;
const MAX_ITEM_LENGTH = 500;
const MAX_URL = 500;
const MAX_META = 300;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

function validText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= MAX_TEXT;
}

function validMeta(value: unknown): value is string {
  return typeof value === 'string' && value.length <= MAX_META;
}

/**
 * Single validator for the approved lesson block format v1 (DEC-025). It returns the
 * normalised blocks (only known fields) and every violation with a field path.
 */
export function validateLessonBlocks(input: unknown): {
  blocks: LessonBlock[];
  errors: FieldError[];
} {
  const errors: FieldError[] = [];

  if (!Array.isArray(input)) {
    return {
      blocks: [],
      errors: [{ field: 'contentBlocks', message: 'contentBlocks phải là mảng' }],
    };
  }

  if (input.length === 0) {
    errors.push({ field: 'contentBlocks', message: 'Cần ít nhất một block' });
  }

  if (input.length > MAX_BLOCKS) {
    errors.push({
      field: 'contentBlocks',
      message: `Không được vượt quá ${MAX_BLOCKS} block`,
    });
  }

  const blocks: LessonBlock[] = [];

  input.slice(0, MAX_BLOCKS).forEach((raw, index) => {
    const field = `contentBlocks[${index}]`;

    if (!isRecord(raw)) {
      errors.push({ field, message: 'Block phải là object' });
      return;
    }

    const type = raw.type;

    if (typeof type !== 'string' || !LESSON_BLOCK_TYPES.includes(type as LessonBlockType)) {
      errors.push({ field: `${field}.type`, message: 'Loại block không hợp lệ' });
      return;
    }

    const blockType = type as LessonBlockType;

    if (blockType === 'heading' || blockType === 'paragraph' || blockType === 'note') {
      if (!validText(raw.text)) {
        errors.push({
          field: `${field}.text`,
          message: `Nội dung phải là chuỗi 1–${MAX_TEXT} ký tự`,
        });
        return;
      }

      blocks.push({ type: blockType, text: raw.text });
      return;
    }

    if (blockType === 'list') {
      if (!Array.isArray(raw.items) || raw.items.length === 0 || raw.items.length > MAX_ITEMS) {
        errors.push({
          field: `${field}.items`,
          message: `Danh sách phải có 1–${MAX_ITEMS} mục`,
        });
        return;
      }

      const invalidIndex = raw.items.findIndex(
        (item) =>
          typeof item !== 'string' || item.trim().length === 0 || item.length > MAX_ITEM_LENGTH
      );

      if (invalidIndex !== -1) {
        errors.push({
          field: `${field}.items[${invalidIndex}]`,
          message: `Mỗi mục phải là chuỗi 1–${MAX_ITEM_LENGTH} ký tự`,
        });
        return;
      }

      blocks.push({
        type: blockType,
        items: raw.items as string[],
        ...(typeof raw.ordered === 'boolean' ? { ordered: raw.ordered } : {}),
      });
      return;
    }

    // image / audio
    if (typeof raw.url !== 'string' || raw.url.length > MAX_URL || !isHttpUrl(raw.url)) {
      errors.push({ field: `${field}.url`, message: 'URL phải là http(s) và tối đa 500 ký tự' });
      return;
    }

    const metaKey = blockType === 'image' ? 'alt' : 'title';

    if (raw[metaKey] !== undefined && !validMeta(raw[metaKey])) {
      errors.push({ field: `${field}.${metaKey}`, message: 'Tối đa 300 ký tự' });
      return;
    }

    blocks.push({
      type: blockType,
      url: raw.url,
      ...(typeof raw[metaKey] === 'string' ? { [metaKey]: raw[metaKey] } : {}),
    } as LessonBlock);
  });

  return { blocks, errors };
}
