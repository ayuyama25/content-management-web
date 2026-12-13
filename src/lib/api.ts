export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api';

export type ApiRequestErrorKind = 'http' | 'network' | 'response';

export class ApiRequestError extends Error {
  public readonly kind: ApiRequestErrorKind;
  public readonly status?: number;

  constructor(kind: ApiRequestErrorKind, message: string, status?: number) {
    super(message);
    this.kind = kind;
    this.status = status;
    this.name = 'ApiRequestError';
  }
}

export async function request(
  path: string,
  init?: RequestInit,
): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, init);
  } catch {
    throw new ApiRequestError('network', 'API request could not be completed');
  }

  if (!response.ok) {
    throw new ApiRequestError(
      'http',
      `API request failed: ${response.status}`,
      response.status,
    );
  }

  return response;
}

export async function requestJson(
  path: string,
  init?: RequestInit,
): Promise<unknown> {
  const response = await request(path, init);
  try {
    return await response.json();
  } catch {
    throw new ApiRequestError('response', 'API response could not be read');
  }
}
