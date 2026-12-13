import { describe, expect, it } from 'vitest';
import {
  getContentIdFromPath,
  getContentIdAfterDeletion,
  getContentPath,
  getContentTitle,
  getLatestContent,
  sortContents,
} from './content.utils.ts';

const contents = [
  {
    id: 2,
    title: 'Second',
    body: 'Body',
    createdAt: '2026-01-02T00:00:00.000Z',
    updatedAt: '2026-01-03T00:00:00.000Z',
  },
  {
    id: 1,
    title: ' First ',
    body: 'Body',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-04T00:00:00.000Z',
  },
  {
    id: 3,
    title: 'Third',
    body: 'Body',
    createdAt: '2026-01-02T00:00:00.000Z',
    updatedAt: '2026-01-03T00:00:00.000Z',
  },
];

describe('content utilities', () => {
  it('sorts by createdAt and uses the ID as a stable tie-breaker', () => {
    expect(sortContents(contents).map((content) => content.id)).toEqual([
      1, 2, 3,
    ]);
  });

  it('selects the most recently updated content', () => {
    expect(getLatestContent(contents)?.id).toBe(1);
  });

  it('selects the next or previous content after deleting the selected item', () => {
    expect(getContentIdAfterDeletion(contents, 2, 2)).toBe(3);
    expect(getContentIdAfterDeletion(contents, 3, 3)).toBe(2);
    expect(getContentIdAfterDeletion([contents[0]], 2, 2)).toBeUndefined();
  });

  it('keeps the current selection when deleting another item', () => {
    expect(getContentIdAfterDeletion(contents, 2, 1)).toBe(1);
  });

  it('shares one URL rule for content links and parsing', () => {
    expect(getContentPath(42)).toBe('/content/42');
    expect(getContentIdFromPath(getContentPath(42))).toBe(42);
    expect(getContentIdFromPath('/content/42/')).toBe(42);
  });

  it('does not treat an invalid content URL as a selected ID', () => {
    expect(getContentIdFromPath('/content/not-a-number')).toBeUndefined();
    expect(getContentIdFromPath('/')).toBeUndefined();
  });

  it('keeps meaningful title whitespace while using a fallback for blank titles', () => {
    expect(getContentTitle(' First ')).toBe(' First ');
    expect(getContentTitle('   ')).toBe('無題のページ');
    expect(getContentTitle(null)).toBe('無題のページ');
  });
});
