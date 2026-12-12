import { describe, expect, it } from 'vitest';
import { parseContents } from './content.ts';

const validContent = {
  id: 1,
  title: 'Title',
  body: 'Body',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

describe('parseContents', () => {
  it('accepts a valid ContentResponse array', () => {
    const contents = [validContent];
    const parsedContents = parseContents(contents);

    expect(parsedContents).toHaveLength(1);
    expect(parsedContents).toEqual(contents);
  });

  it('rejects a response with missing required fields', () => {
    expect(() => parseContents([{ id: 1 }])).toThrow(
      'API response does not match the Content[] contract',
    );
  });

  it('accepts an empty response', () => {
    expect(parseContents([])).toEqual([]);
  });

  it('accepts null fields from the API contract', () => {
    expect(
      parseContents([{ ...validContent, title: null, body: null }]),
    ).toHaveLength(1);
  });

  it('accepts business-limit violations for existing data', () => {
    expect(
      parseContents([
        { ...validContent, title: 'a'.repeat(51), body: 'b'.repeat(2001) },
      ]),
    ).toHaveLength(1);
  });

  it('rejects a response that is not an array', () => {
    expect(() => parseContents({ data: [validContent] })).toThrow(
      'API response does not match the Content[] contract',
    );
  });

  it('rejects invalid date strings', () => {
    expect(() =>
      parseContents([{ ...validContent, createdAt: 'not-a-date' }]),
    ).toThrow('API response does not match the Content[] contract');
  });

  it('rejects a non-integer API id', () => {
    expect(() => parseContents([{ ...validContent, id: 1.5 }])).toThrow(
      'API response does not match the Content[] contract',
    );
  });
});
