import { describe, expect, it } from 'vitest';
import {
  CONTENT_INPUT_SAFE_LIMIT,
  countGraphemeClusters,
  validateContentField,
} from './content.validation.ts';

describe('content validation', () => {
  it('counts user-perceived characters as grapheme clusters', () => {
    expect(countGraphemeClusters('👨‍👩‍👧‍👦が')).toBe(2);
  });

  it('validates title and body boundaries', () => {
    expect(validateContentField('title', 'a').valid).toBe(true);
    expect(validateContentField('title', 'a'.repeat(50)).valid).toBe(true);
    expect(validateContentField('title', 'a'.repeat(51)).valid).toBe(false);
    expect(validateContentField('body', 'a'.repeat(9)).valid).toBe(false);
    expect(validateContentField('body', 'a'.repeat(10)).valid).toBe(true);
    expect(validateContentField('body', 'a'.repeat(2_000)).valid).toBe(true);
    expect(validateContentField('body', 'a'.repeat(2_001)).valid).toBe(false);
  });

  it('rejects blank values without trimming the submitted value', () => {
    expect(validateContentField('title', '   ').valid).toBe(false);
    expect(validateContentField('body', '\n\t').valid).toBe(false);
    expect(validateContentField('title', ' title ').valid).toBe(true);
  });

  it('rejects values over the technical safety limit', () => {
    const result = validateContentField(
      'title',
      'a'.repeat(CONTENT_INPUT_SAFE_LIMIT + 1),
    );

    expect(result.valid).toBe(false);
    expect(result.message).toContain('安全上限');
  });
});
