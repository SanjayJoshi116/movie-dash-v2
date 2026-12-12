import { ApiRequestError } from '../utils/api';
import { serverErrorMessage } from '../utils/httpError';

/**
 * How a catalogue load failed:
 * - `unreachable`: no response, a gateway error (Vite's proxy answers a stopped API with an
 *   empty-bodied 502), or a 500 with no error text (Express always sends `{ error }`, so that one
 *   came from something in between);
 * - `loading`: 503, the server is still loading the catalogue;
 * - `server`: any other status: the server's text, else the request's message;
 * - `bad-response`: not an HTTP failure (e.g. a 200 that isn't a list).
 */
export type LoadErrorKind = 'unreachable' | 'loading' | 'server' | 'bad-response';

export interface LoadError {
  kind: LoadErrorKind;
  message: string;
}

export const UNREACHABLE_MESSAGE =
  "Can't reach the catalogue server. Is it running? Start it with npm run dev (development) or npm start.";

/** Delays before each automatic first-load retry (7.5 s in all); only for `unreachable`/`loading`. */
export const FIRST_LOAD_RETRY_DELAYS: readonly number[] = [500, 1000, 2000, 4000];

/** A cancelled request is not a failure: the caller checks `isAborted` and never classifies it. */
export function classifyLoadError(err: unknown): LoadError {
  if (!(err instanceof ApiRequestError)) {
    return { kind: 'bad-response', message: err instanceof Error ? err.message : 'Unknown error' };
  }
  const text = serverErrorMessage(err);
  const status = err.status;
  if (err.kind !== 'http' || status === 502 || status === 504 || (status === 500 && text === undefined)) {
    return { kind: 'unreachable', message: UNREACHABLE_MESSAGE };
  }
  if (status === 503) return { kind: 'loading', message: text ?? err.message };
  return { kind: 'server', message: text ?? err.message };
}

/** The delay before first-load retry number `attempt` (0-based), or `null` to give up and show the error. */
export function firstLoadRetryDelay(kind: LoadErrorKind, attempt: number): number | null {
  if (kind !== 'unreachable' && kind !== 'loading') return null;
  return FIRST_LOAD_RETRY_DELAYS[attempt] ?? null;
}
