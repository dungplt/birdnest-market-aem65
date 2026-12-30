/** A failed call of the backend. Status 0 means that no usable answer arrived. */
export class ApiError extends Error {
  constructor(readonly status: number, readonly code: string) {
    super(`API error ${status} ${code}`);
    this.name = 'ApiError';
  }
}

const TIME_LIMIT_MS = 10000;

/** Returns the JSON body of a GET request. Throws only ApiError. */
export async function getJson<T>(url: string): Promise<T> {
  // AbortSignal.timeout is not in Safari 15.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIME_LIMIT_MS);
  let response: Response;
  let body;
  try {
    response = await fetch(url, { signal: controller.signal });
    body = await response.json();
  } catch {
    throw new ApiError(0, '');
  } finally {
    clearTimeout(timer);
  }
  if (!response.ok) {
    throw new ApiError(response.status, body?.code ?? '');
  }
  return body as T;
}
