import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { ApiRequestError, deleteJson, getJson, isAborted, postJson } from '../../src/utils/api';

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

/** Replaces `fetch` with `answer`, recording each call's URL and init. */
function stubFetch(answer: (url: string, init: RequestInit) => Promise<Response> | Response) {
  const calls: { url: string; init: RequestInit }[] = [];
  globalThis.fetch = (async (input: string | URL | Request, init: RequestInit = {}) => {
    const url = String(input);
    calls.push({ url, init });
    return answer(url, init);
  }) as typeof fetch;
  return calls;
}

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...headers } });

test('getJson params: undefined values left out, numbers stringified, text encoded', async () => {
  const calls = stubFetch(() => json([]));
  await getJson('/api/tmdb/search', { params: { query: 'Heat', year: undefined, personId: 7 } });
  await getJson('/api/x', { params: {} });
  await getJson('/api/x', { params: { q: 'a b&c' } });
  assert.deepEqual(calls.map((c) => c.url), ['/api/tmdb/search?query=Heat&personId=7', '/api/x', '/api/x?q=a+b%26c']);
});

test('getJson: returns the body and the ETag', async () => {
  const calls = stubFetch(() => json([{ 'Movie ID': '1' }], 200, { ETag: 'W/"boot-v3"' }));
  const res = await getJson<unknown[]>('/api/movies');
  assert.deepEqual(res, { data: [{ 'Movie ID': '1' }], etag: 'W/"boot-v3"' });
  assert.equal(calls[0].init.method, 'GET');
});

test('getJson: a 2xx answer that is not JSON resolves with its text; no ETag is undefined', async () => {
  stubFetch(() => new Response('<html>proxy</html>', { status: 200 }));
  assert.deepEqual(await getJson('/api/movies'), { data: '<html>proxy</html>', etag: undefined });
});

test("a non-2xx answer is an http error with the server's body and axios's message", async () => {
  stubFetch(() => json({ error: 'Data still loading' }, 503));
  const err = await getJson('/api/movies').catch((e: unknown) => e);
  assert.ok(err instanceof ApiRequestError);
  assert.equal(err.kind, 'http');
  assert.equal(err.status, 503);
  assert.deepEqual(err.body, { error: 'Data still loading' });
  assert.equal(err.message, 'Request failed with status code 503');
});

test('an empty or non-JSON error body is no body', async () => {
  stubFetch(() => new Response('', { status: 502 }));
  const empty = await getJson('/api/movies').catch((e: unknown) => e);
  assert.ok(empty instanceof ApiRequestError && empty.status === 502 && empty.body === undefined);
  stubFetch(() => new Response('Bad Gateway', { status: 502 }));
  const text = await getJson('/api/movies').catch((e: unknown) => e);
  assert.ok(text instanceof ApiRequestError && text.body === undefined);
});

test('no answer is a network error; an abort is aborted, not a failure', async () => {
  stubFetch(() => Promise.reject(new TypeError('Failed to fetch')));
  const net = await getJson('/api/movies').catch((e: unknown) => e);
  assert.ok(net instanceof ApiRequestError && net.kind === 'network' && net.message === 'Network Error');
  assert.equal(isAborted(net), false);

  const controller = new AbortController();
  stubFetch(() => {
    controller.abort();
    return Promise.reject(new DOMException('The operation was aborted.', 'AbortError'));
  });
  const aborted = await getJson('/api/movies', { signal: controller.signal }).catch((e: unknown) => e);
  assert.ok(isAborted(aborted));
  assert.equal(isAborted(new Error('x')), false);
});

test('postJson sends JSON with its header and returns the answer; deleteJson uses DELETE', async () => {
  const calls = stubFetch(() => json({ deleted: ['1'], missing: [] }));
  assert.deepEqual(await postJson('/api/movies/bulk-delete', { ids: ['1'] }), { deleted: ['1'], missing: [] });
  assert.equal(calls[0].init.method, 'POST');
  assert.equal(calls[0].init.body, '{"ids":["1"]}');
  assert.equal((calls[0].init.headers as Record<string, string>)['Content-Type'], 'application/json');

  await postJson('/api/movies/1/restore');
  assert.equal(calls[1].init.body, undefined);

  await deleteJson('/api/movies/1');
  assert.equal(calls[2].init.method, 'DELETE');
});
