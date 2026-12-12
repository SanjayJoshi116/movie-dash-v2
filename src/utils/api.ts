/**
 * The web app's API requests, over the browser's `fetch` (`client-fetch-api`): axios stays a
 * server-only dependency (its reason, undici TLS resets behind AV/proxy inspection, is about the
 * server's outbound TMDB calls), so the landing bundle doesn't carry it.
 *
 * Every failure is an `ApiRequestError`: `http` (an answer with a non-2xx status; `body` is its
 * parsed JSON, if any), `network` (no answer) or `aborted` (the caller's `AbortSignal`). The
 * messages match axios's, so fallback texts read as before. A 2xx answer that isn't JSON (a proxy's
 * HTML page) resolves with the raw text as `data`; callers check the shape they expect.
 */

export type ApiErrorKind = 'http' | 'network' | 'aborted';

export class ApiRequestError extends Error {
  readonly kind: ApiErrorKind;
  /** The HTTP status (only for `http`). */
  readonly status?: number;
  /** The answer's parsed JSON body (only for `http`; `undefined` when it had none or wasn't JSON). */
  readonly body?: unknown;

  constructor(kind: ApiErrorKind, message: string, status?: number, body?: unknown) {
    super(message);
    this.name = 'ApiRequestError';
    this.kind = kind;
    this.status = status;
    this.body = body;
  }
}

/** True for a request the caller cancelled (not a failure to report). */
export const isAborted = (err: unknown): boolean => err instanceof ApiRequestError && err.kind === 'aborted';

export type QueryParams = Record<string, string | number | undefined>;

/** `url` with `params` appended; a param whose value is `undefined` is left out (like axios). */
function withParams(url: string, params?: QueryParams): string {
  if (!params) return url;
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value !== undefined) query.append(key, String(value));
  const text = query.toString();
  return text ? `${url}${url.includes('?') ? '&' : '?'}${text}` : url;
}

async function readBody(res: Response): Promise<unknown> {
  const text = await res.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

async function request<T>(url: string, init: RequestInit): Promise<{ data: T; etag: string | undefined }> {
  let res: Response;
  let body: unknown;
  try {
    res = await fetch(url, init);
    body = await readBody(res);
  } catch (err) {
    // No answer, or its body broke off; either may be the caller's abort.
    if (init.signal?.aborted || (err instanceof DOMException && err.name === 'AbortError')) {
      throw new ApiRequestError('aborted', 'canceled');
    }
    throw new ApiRequestError('network', 'Network Error');
  }
  if (!res.ok) {
    const json = typeof body === 'object' && body !== null ? body : undefined;
    throw new ApiRequestError('http', `Request failed with status code ${res.status}`, res.status, json);
  }
  // A 304 revalidation reaches us as a 200 with the cached body and headers, ETag included.
  return { data: body as T, etag: res.headers.get('etag') ?? undefined };
}

/** GET a JSON answer, with its `ETag` (the catalogue load skips an unchanged list). */
export function getJson<T>(url: string, options: { params?: QueryParams; signal?: AbortSignal } = {}) {
  return request<T>(withParams(url, options.params), { method: 'GET', signal: options.signal, headers: { Accept: 'application/json' } });
}

/** POST a JSON body; resolves with the JSON answer. */
export async function postJson<T>(url: string, body?: unknown): Promise<T> {
  const { data } = await request<T>(url, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return data;
}

/** DELETE; resolves with the JSON answer. */
export async function deleteJson<T>(url: string): Promise<T> {
  const { data } = await request<T>(url, { method: 'DELETE', headers: { Accept: 'application/json' } });
  return data;
}
