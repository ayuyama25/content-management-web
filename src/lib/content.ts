import { ApiRequestError, request, requestJson } from './api.ts';
import type {
  ContentCreateRequest,
  ContentResponse,
  ContentUpdateRequest,
} from '../types/content.types.ts';

function isValidDateString(value: unknown): value is string {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value));
}

export function isContentResponse(value: unknown): value is ContentResponse {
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

export function parseContent(value: unknown): ContentResponse {
  if (!isContentResponse(value)) {
    throw new Error('API response does not match the Content contract');
  }

  return value;
}

export async function updateContent(
  id: number,
  payload: ContentUpdateRequest,
  signal?: AbortSignal,
): Promise<ContentResponse> {
  return parseContent(
    await requestJson(`/content/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal,
    }),
  );
}

export async function createContent(
  payload: ContentCreateRequest,
  signal?: AbortSignal,
): Promise<ContentResponse> {
  let response: unknown;
  try {
    response = await requestJson('/content', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal,
    });
    return parseContent(response);
  } catch (error) {
    if (error instanceof ApiRequestError) {
      throw error;
    }

    throw new ApiRequestError(
      'response',
      'API response does not match the Content contract',
    );
  }
}

export async function deleteContent(
  id: number,
  signal?: AbortSignal,
): Promise<void> {
  await request(`/content/${id}`, {
    method: 'DELETE',
    signal,
  });
}
