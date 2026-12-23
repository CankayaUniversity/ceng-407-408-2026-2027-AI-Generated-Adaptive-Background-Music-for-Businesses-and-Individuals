/**
 * Calls to the demo server (apps/demo). Paths are relative: `next dev` forwards
 * them (next.config.ts) and a static build is served from the same origin.
 */

const UNREACHABLE = 'The demo server did not answer. Start apps/demo on port 8000 and try again.';

/** An error answer from the server, with the text it gave as the message. */
export class ApiError extends Error {
  /** The HTTP status; 0 when the server did not answer. */
  constructor(message: string, readonly status = 0) {
    super(message);
  }
}

function errorText(body: unknown, status: number): string {
  const detail = (body as {detail?: unknown} | null)?.detail;
  if (typeof detail === 'string') {
    return detail;
  }
  // FastAPI reports invalid fields as a list of {msg}.
  if (Array.isArray(detail)) {
    return detail.map(d => (d as {msg?: string}).msg ?? 'invalid value').join('; ');
  }
  // The dev proxy answers with a plain 500 when nothing listens on the server's port.
  return status >= 500 ? UNREACHABLE : `Request failed (HTTP ${status}).`;
}

export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, init);
  } catch {
    throw new ApiError(UNREACHABLE);
  }
  const body: unknown = await res.json().catch(() => null);
  if (!res.ok || body === null) {
    const status = res.ok ? 500 : res.status;
    throw new ApiError(errorText(body, status), status);
  }
  return body as T;
}

export function postJson<T>(path: string, data: unknown): Promise<T> {
  return request<T>(path, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(data),
  });
}
