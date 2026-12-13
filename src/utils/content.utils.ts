import type { ContentResponse } from '../types/content.types.ts';

export const CONTENT_ROUTE = 'content/:id';
export const NEW_CONTENT_PATH = '/content/new';
export const NEW_CONTENT_ROUTE = 'content/new';

export function getContentPath(id: number): string {
  return `/content/${id}`;
}

export function sortContents(contents: ContentResponse[]): ContentResponse[] {
  return [...contents].sort((left, right) => {
    const createdAtOrder =
      Date.parse(left.createdAt) - Date.parse(right.createdAt);

    return createdAtOrder || left.id - right.id;
  });
}

export function getLatestContent(
  contents: ContentResponse[],
): ContentResponse | undefined {
  return contents.reduce<ContentResponse | undefined>((latest, content) => {
    const updatedAt = Date.parse(content.updatedAt);

    if (!latest || updatedAt > Date.parse(latest.updatedAt)) {
      return content;
    }

    if (updatedAt === Date.parse(latest.updatedAt) && content.id > latest.id) {
      return content;
    }

    return latest;
  }, undefined);
}

export function getContentIdAfterDeletion(
  contents: ContentResponse[],
  deletedId: number,
  selectedId?: number,
): number | undefined {
  if (selectedId !== deletedId) {
    return selectedId;
  }

  const sortedContents = sortContents(contents);
  const deletedIndex = sortedContents.findIndex(
    (content) => content.id === deletedId,
  );
  if (deletedIndex < 0) {
    return undefined;
  }

  return (
    sortedContents[deletedIndex + 1]?.id ?? sortedContents[deletedIndex - 1]?.id
  );
}

export function getContentIdFromPath(pathname: string): number | undefined {
  const match = pathname.match(/^\/content\/(\d+)\/?$/);

  if (!match) {
    return undefined;
  }

  const id = Number(match[1]);
  return Number.isSafeInteger(id) ? id : undefined;
}

export function isContentPath(pathname: string): boolean {
  return pathname.startsWith('/content/');
}

export function isNewContentPath(pathname: string): boolean {
  return pathname === NEW_CONTENT_PATH || pathname === `${NEW_CONTENT_PATH}/`;
}

export function getContentTitle(title: string | null): string {
  return title?.trim() ? title : '無題のページ';
}
