import type {
  ContentEditorField,
  ContentValidationResult,
} from '../types/content.types.ts';

export const CONTENT_INPUT_SAFE_LIMIT = 100_000;

const CONTENT_VALIDATION_RULES: Record<
  ContentEditorField,
  { label: string; min: number; max: number }
> = {
  title: { label: 'タイトル', min: 1, max: 50 },
  body: { label: '本文', min: 10, max: 2_000 },
};

const graphemeSegmenter = new Intl.Segmenter(undefined, {
  granularity: 'grapheme',
});

export function countGraphemeClusters(value: string): number {
  let count = 0;

  for (const _segment of graphemeSegmenter.segment(value)) {
    count += 1;
  }

  return count;
}

export function validateContentField(
  field: ContentEditorField,
  value: string,
): ContentValidationResult {
  const rule = CONTENT_VALIDATION_RULES[field];

  if (value.length > CONTENT_INPUT_SAFE_LIMIT) {
    return {
      valid: false,
      message: `${rule.label}が安全上限を超えています。入力を短くしてください。`,
      code: 'safeLimit',
      length: value.length,
    };
  }

  if (value.trim().length === 0) {
    return {
      valid: false,
      message: `${rule.label}を入力してください。`,
      code: 'required',
    };
  }

  const length = countGraphemeClusters(value);
  if (length < rule.min || length > rule.max) {
    return {
      valid: false,
      message: `${rule.label}は${rule.min}〜${rule.max}文字で入力してください。`,
      code: 'length',
      length,
    };
  }

  return { valid: true };
}

export function getContentValidationMessage(
  value: string,
  result: ContentValidationResult,
): string | undefined {
  if (result.valid || !result.message) {
    return undefined;
  }

  if (result.code !== 'length') {
    return result.message;
  }

  return `${result.message} 現在${result.length ?? countGraphemeClusters(value)}文字です。`;
}
