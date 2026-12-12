import { ApiRequestError } from './api';

/**
 * The server's `{ error }` text from a failed request (`ApiRequestError`), or `undefined` when it
 * sent none. Blank text counts as none, so callers' `??` fallback still shows a message (B180).
 */
export function serverErrorMessage(err: unknown): string | undefined {
  if (!(err instanceof ApiRequestError)) return undefined;
  const body = err.body;
  if (typeof body === 'object' && body !== null) {
    const { error } = body as { error?: unknown };
    if (typeof error === 'string' && error.trim()) return error;
  }
  return undefined;
}

/** True when `err` is a failed request whose answer had this HTTP status. */
export function hasStatus(err: unknown, status: number): boolean {
  return err instanceof ApiRequestError && err.status === status;
}
