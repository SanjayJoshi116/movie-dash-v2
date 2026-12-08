// Coverage for the server-exposure "unknown host names are refused" requirement (DNS-rebinding
// guard). fetch() can't set a Host header, so these requests go through node:http.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { serverPool } from './helpers';
import { resolveAllowedHosts } from '../bootstrap';
import type { Request, Response } from 'express';
import { hostCheck, hostnameOf } from '../hostCheck';

const start = serverPool();

interface RawResponse { status: number; body: string; contentType: string | undefined }

/** GET `p` with this exact Host header (`null`: none at all). */
function getWithHost(baseUrl: string, p: string, host: string | null): Promise<RawResponse> {
  const { hostname, port } = new URL(baseUrl);
  return new Promise((resolve, reject) => {
    const req = http.request(
      { hostname, port, path: p, method: 'GET', setHost: false, headers: host === null ? {} : { Host: host } },
      (res) => {
        let body = '';
        res.setEncoding('utf8');
        res.on('data', (c: string) => { body += c; });
        res.on('end', () => resolve({ status: res.statusCode ?? 0, body, contentType: res.headers['content-type'] }));
      },
    );
    req.on('error', reject);
    req.end();
  });
}

describe('hostnameOf', () => {
  for (const [input, expected] of [
    ['localhost:5000', 'localhost'], ['LOCALHOST', 'localhost'], ['localhost.', 'localhost'],
    ['127.0.0.1:5000', '127.0.0.1'], ['[::1]:5000', '[::1]'], ['::1', '[::1]'], ['Media-PC', 'media-pc'],
  ] as const) {
    it(`${JSON.stringify(input)} → ${expected}`, () => assert.equal(hostnameOf(input), expected));
  }
});

describe('Requests for unknown host names are refused', () => {
  const loopback = () => resolveAllowedHosts('127.0.0.1', []);

  it('a rebinding name gets 421 plain text, and a delete through it changes nothing', async () => {
    const s = await start({ allowedHosts: loopback() });
    const before = fs.readFileSync(s.csvPath, 'utf8');
    const res = await getWithHost(s.baseUrl, '/api/movies', 'attacker.example:5000');
    assert.equal(res.status, 421);
    assert.match(res.contentType ?? '', /^text\/plain/);
    const { hostname, port } = new URL(s.baseUrl);
    const status = await new Promise<number>((resolve, reject) => {
      const req = http.request({ hostname, port, path: '/api/movies/1', method: 'DELETE', setHost: false, headers: { Host: 'attacker.example' } },
        (r) => { r.resume(); r.on('end', () => resolve(r.statusCode ?? 0)); });
      req.on('error', reject);
      req.end();
    });
    assert.equal(status, 421);
    assert.equal(fs.readFileSync(s.csvPath, 'utf8'), before);
  });

  it('a request with no Host header is refused', async () => {
    const s = await start({ allowedHosts: loopback() });
    // Node's HTTP server answers an HTTP/1.1 request without Host itself (400), before the app.
    assert.equal((await getWithHost(s.baseUrl, '/api/health', null)).status, 400);
    // The guard covers the case Node lets through (HTTP/1.0, where Host is optional).
    let status = 0;
    let nextCalled = false;
    const res = { status(c: number) { status = c; return res; }, type() { return res; }, send() { return res; } };
    hostCheck(new Set(['localhost']))({ headers: {} } as Request, res as unknown as Response, () => { nextCalled = true; });
    assert.equal(status, 421);
    assert.equal(nextCalled, false);
  });

  for (const host of ['localhost:5000', 'localhost:3000', '127.0.0.1:5000', '[::1]:5000', 'LocalHost']) {
    it(`local name ${host} passes`, async () => {
      const s = await start({ allowedHosts: loopback() });
      assert.equal((await getWithHost(s.baseUrl, '/api/health', host)).status, 200);
    });
  }

  it('SPA paths are guarded too', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'movie-dash-hostcheck-'));
    fs.writeFileSync(path.join(dir, 'index.html'), '<!doctype html><title>app</title>');
    try {
      const s = await start({ allowedHosts: loopback(), staticDir: dir });
      assert.equal((await getWithHost(s.baseUrl, '/movies', 'attacker.example')).status, 421);
      assert.equal((await getWithHost(s.baseUrl, '/movies', 'localhost:5000')).status, 200);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('configured extra hosts pass; others still get 421', async () => {
    const s = await start({ allowedHosts: resolveAllowedHosts('0.0.0.0', ['192.168.1.20', 'media-pc']) });
    assert.equal((await getWithHost(s.baseUrl, '/api/health', 'media-pc:5000')).status, 200);
    assert.equal((await getWithHost(s.baseUrl, '/api/health', '192.168.1.20:5000')).status, 200);
    assert.equal((await getWithHost(s.baseUrl, '/api/health', 'other-pc:5000')).status, 421);
  });

  it('no allowlist (wildcard listen without ALLOWED_HOSTS): every host passes', async () => {
    const s = await start({ allowedHosts: resolveAllowedHosts('0.0.0.0', []) });
    assert.equal((await getWithHost(s.baseUrl, '/api/health', 'anything.example')).status, 200);
  });
});
