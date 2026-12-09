import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios';
import {
  FIRST_LOAD_RETRY_DELAYS,
  UNREACHABLE_MESSAGE,
  classifyLoadError,
  firstLoadRetryDelay,
  type LoadErrorKind,
} from '../../src/contexts/moviesLoad';

/** An axios error as a failed request produces it: with a response (status + body) or none. */
function httpError(status?: number, data?: unknown): AxiosError {
  const config = { headers: new AxiosHeaders() };
  const response: AxiosResponse | undefined = status === undefined
    ? undefined
    : { status, statusText: '', headers: {}, config, data };
  return new AxiosError(
    status === undefined ? 'Network Error' : `Request failed with status code ${status}`,
    status === undefined ? 'ERR_NETWORK' : 'ERR_BAD_RESPONSE',
    config,
    undefined,
    response,
  );
}

test('classifyLoadError: unreachable server', () => {
  const cases: [string, AxiosError][] = [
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

test("classifyLoadError: another status without text falls back to axios's message", () => {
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
