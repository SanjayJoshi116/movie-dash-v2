// What the server tells browsers and clients about itself (server-test-coverage): CORS limited to the
// configured client origin, compressed responses, and the standard rate-limit headers. CORS and
// compression go through node:http, because fetch decodes gzip by itself and may refuse to send an
// Origin header; node:http sends exactly the headers given and returns the raw bytes.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import zlib from 'node:zlib';
import { NEW_FILE_COLUMNS } from '../catalogueStore';
import { csvFile, request, row, serverPool } from './helpers';

const start = serverPool();

interface RawResponse { status: number; headers: http.IncomingHttpHeaders; body: Buffer }

function raw(baseUrl: string, p: string, { method = 'GET', headers = {} }: { method?: string; headers?: Record<string, string> } = {}): Promise<RawResponse> {
  return new Promise((resolve, reject) => {
    const req = http.request(new URL(p, baseUrl), { method, headers }, (res) => {
      const chunks: Buffer[] = [];
      res.on('data', (c: Buffer) => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode ?? 0, headers: res.headers, body: Buffer.concat(chunks) }));
      res.on('error', reject);
    });
    req.on('error', reject);
    req.end();
  });
}

const CLIENT = 'http://localhost:3000';

describe('CORS names only the configured client origin', () => {
  it('allows the configured origin', async () => {
    const s = await start({ clientOrigin: CLIENT });
    const res = await raw(s.baseUrl, '/api/movies', { headers: { Origin: CLIENT } });
    assert.equal(res.status, 200);
    assert.equal(res.headers['access-control-allow-origin'], CLIENT);
  });

  it('answers another origin with the configured one, never echoing the caller or a wildcard', async () => {
    const s = await start({ clientOrigin: CLIENT });
    for (const origin of ['http://evil.example', 'null', CLIENT.replace('3000', '3001')]) {
      const res = await raw(s.baseUrl, '/api/movies', { headers: { Origin: origin } });
      assert.equal(res.headers['access-control-allow-origin'], CLIENT, `Origin: ${origin}`);
    }
    const noOrigin = await raw(s.baseUrl, '/api/health');
    assert.notEqual(noOrigin.headers['access-control-allow-origin'], '*');
  });

  it('answers a preflight with the allowed methods', async () => {
    const s = await start({ clientOrigin: CLIENT });
    const res = await raw(s.baseUrl, '/api/movies', {
      method: 'OPTIONS',
      headers: { Origin: CLIENT, 'Access-Control-Request-Method': 'DELETE' },
    });
    assert.equal(res.status, 204);
    assert.equal(res.headers['access-control-allow-origin'], CLIENT);
    const methods = String(res.headers['access-control-allow-methods']).split(',').map((m) => m.trim());
    for (const m of ['GET', 'POST', 'DELETE']) assert.ok(methods.includes(m), `${m} in ${methods.join(', ')}`);
  });
});

describe('API responses are compressed for clients that accept it', () => {
  it('gzips a list over 1 kB for a client that accepts it, marked as varying by encoding; plain otherwise', async () => {
    const rows = Array.from({ length: 20 }, (_, i) => row({ 'Movie ID': String(i + 1), Name: `Movie number ${i + 1}` }));
    const s = await start({ csv: csvFile({ header: NEW_FILE_COLUMNS, rows }) });

    const plain = await raw(s.baseUrl, '/api/movies');
    assert.equal(plain.status, 200);
    assert.equal(plain.headers['content-encoding'], undefined, 'no encoding asked for, none used');
    assert.ok(plain.body.length > 1024, `the list is ${plain.body.length} bytes, too small to test compression`);
    assert.equal(JSON.parse(plain.body.toString('utf8')).length, 20);

    const gz = await raw(s.baseUrl, '/api/movies', { headers: { 'Accept-Encoding': 'gzip' } });
    assert.equal(gz.status, 200);
    assert.equal(gz.headers['content-encoding'], 'gzip');
    assert.match(String(gz.headers.vary), /accept-encoding/i);
    assert.ok(gz.body.length < plain.body.length, 'the gzipped body is smaller');
    assert.deepEqual(JSON.parse(zlib.gunzipSync(gz.body).toString('utf8')), JSON.parse(plain.body.toString('utf8')));
  });
});

describe('Rate-limit state is reported in standard headers', () => {
  it('reports the limit, a decreasing remaining count and the reset, and no legacy headers', async () => {
    const s = await start({ rateLimitPerMinute: 10 });
    const first = await request(s.baseUrl, '/api/health');
    const second = await request(s.baseUrl, '/api/movies');
    for (const res of [first, second]) {
      assert.ok(res.headers.get('ratelimit-policy'), 'RateLimit-Policy');
      assert.equal(res.headers.get('ratelimit-limit'), '10');
      assert.match(res.headers.get('ratelimit-reset') ?? '', /^\d+$/);
      const legacy = [...res.headers.keys()].filter((k) => k.startsWith('x-ratelimit-'));
      assert.deepEqual(legacy, [], 'no X-RateLimit-* headers');
    }
    assert.equal(Number(second.headers.get('ratelimit-remaining')), Number(first.headers.get('ratelimit-remaining')) - 1);
  });
});
