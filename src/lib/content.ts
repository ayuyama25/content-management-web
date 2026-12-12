import { requestJson } from './api.ts';
import type { ContentResponse } from '../types/content.types.ts';

function isValidDateString(value: unknown): value is string {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value));
}

function isContentResponse(value: unknown): value is ContentResponse {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const content = value as Record<string, unknown>;
  return (
    typeof content.id === 'number' &&
    Number.isInteger(content.id) &&
    (typeof content.title === 'string' || content.title === null) &&
    (typeof content.body === 'string' || content.body === null) &&
    isValidDateString(content.createdAt) &&
    isValidDateString(content.updatedAt)
  );
}

export function parseContents(value: unknown): ContentResponse[] {
  if (!Array.isArray(value) || !value.every(isContentResponse)) {
    throw new Error('API response does not match the Content[] contract');
  }

  return value;
}

export async function getContents(
  signal?: AbortSignal,
): Promise<ContentResponse[]> {
  return parseContents(await requestJson('/content', { signal }));
}
