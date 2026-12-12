import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ApiRequestError } from '../../src/utils/api';
import {
  FIRST_LOAD_RETRY_DELAYS,
  UNREACHABLE_MESSAGE,
  classifyLoadError,
  firstLoadRetryDelay,
  type LoadErrorKind,
} from '../../src/contexts/moviesLoad';

/** A failed request as the request layer reports it: with an answer (status + body) or none. */
function httpError(status?: number, data?: unknown): ApiRequestError {
  if (status === undefined) return new ApiRequestError('network', 'Network Error');
  // The layer keeps only a JSON object body; an empty or text body is no body.
  const body = typeof data === 'object' && data !== null ? data : undefined;
  return new ApiRequestError('http', `Request failed with status code ${status}`, status, body);
}

// spec: frontend-performance | Load failures read the same as before
test('classifyLoadError: unreachable server', () => {
  const cases: [string, ApiRequestError][] = [
    ['no response', httpError()],
    ["Vite proxy's empty 502", httpError(502, '')],
    ['502 with a body', httpError(502, { error: 'Bad gateway' })],
    ['504', httpError(504, '')],
    ['500 with an empty body', httpError(500, '')],
    ['500 with blank error text', httpError(500, { error: '  ' })],
  ];
  for (const [name, err] of cases) {
    assert.deepEqual(classifyLoadError(err), { kind: 'unreachable', message: UNREACHABLE_MESSAGE }, name);
  }
});

test("classifyLoadError: the server's own error text", () => {
  const reason = 'Catalogue file could not be loaded; see server log';
  assert.deepEqual(classifyLoadError(httpError(500, { error: reason })), { kind: 'server', message: reason });
  assert.deepEqual(classifyLoadError(httpError(404, { error: 'Not found' })), { kind: 'server', message: 'Not found' });
});

test("classifyLoadError: another status without text falls back to the request's message", () => {
  assert.deepEqual(
    classifyLoadError(httpError(418, '')),
    { kind: 'server', message: 'Request failed with status code 418' },
  );
});

test('classifyLoadError: 503 is "still loading"', () => {
  assert.deepEqual(
    classifyLoadError(httpError(503, { error: 'Data still loading' })),
    { kind: 'loading', message: 'Data still loading' },
  );
  assert.equal(classifyLoadError(httpError(503, '')).kind, 'loading');
});

test('classifyLoadError: a non-HTTP failure is a bad response', () => {
  assert.deepEqual(
    classifyLoadError(new Error('Unexpected response from the server')),
    { kind: 'bad-response', message: 'Unexpected response from the server' },
  );
  assert.deepEqual(classifyLoadError('weird'), { kind: 'bad-response', message: 'Unknown error' });
});

test('firstLoadRetryDelay: unreachable and loading retry with backoff, then give up', () => {
  for (const kind of ['unreachable', 'loading'] as const) {
    FIRST_LOAD_RETRY_DELAYS.forEach((delay, attempt) => assert.equal(firstLoadRetryDelay(kind, attempt), delay));
    assert.equal(firstLoadRetryDelay(kind, FIRST_LOAD_RETRY_DELAYS.length), null);
  }
  assert.deepEqual([...FIRST_LOAD_RETRY_DELAYS], [500, 1000, 2000, 4000]);
});

test('firstLoadRetryDelay: server errors and bad responses fail at once', () => {
  for (const kind of ['server', 'bad-response'] as LoadErrorKind[]) {
    assert.equal(firstLoadRetryDelay(kind, 0), null);
  }
});
