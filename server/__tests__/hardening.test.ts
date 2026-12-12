// Coverage for the harden-catalogue-server change (archived 2026-11-04): server-resilience (secret-free logs, no
// crash on handler errors) and the catalog-persistence additions (duplicate headers, boot-scoped
// ETag, delete vs. external writes, transient rename locks, non-fatal post-write stat, fresh reads).
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import util from 'node:util';
import type axios from 'axios';
import { createTmdbClient, TmdbRequestError, tmdbErrorStatus } from '../tmdb';
import type { FsHooks } from '../app';
import {
  serverPool, request, postJson, readCsvRows, deferred, stubTmdb, tmdbDetails, csvRow, HEADER,
  errnoError, reached, isPending, type TestServer,
} from './helpers';

type MovieJson = Record<string, string>;

const start = serverPool();

const SECRET = 'SECRET-TMDB-KEY-123';
const ids = async (s: TestServer) => (await readCsvRows(s.csvPath)).map((r) => r['Movie ID']);

/**
 * An axios-shaped error carrying the key everywhere a real AxiosError does (config.params, the
 * request path/header, the response's request) — what util.inspect used to print into the logs.
 */
function leakyAxiosError(status?: number): Error {
  const url = `https://api.themoviedb.org/3/x?api_key=${SECRET}`;
  const request = { path: `/3/x?api_key=${SECRET}`, _header: `GET /3/x?api_key=${SECRET} HTTP/1.1` };
  return Object.assign(new Error(status ? `Request failed with status code ${status}` : 'socket hang up'), {
    isAxiosError: true,
    code: status ? 'ERR_BAD_RESPONSE' : 'ECONNRESET',
    config: { url, params: { api_key: SECRET } },
    request,
    ...(status ? { response: { status, request, config: { params: { api_key: SECRET } } } } : {}),
  });
}

/** The real TMDB client over a fake HTTP layer that always fails with a leaky error. */
function failingRealClient(status?: number) {
  const httpGet = (async () => { throw leakyAxiosError(status); }) as unknown as typeof axios.get;
  return createTmdbClient({ apiKey: SECRET, httpGet, sleep: async () => undefined });
}

const logged = (s: TestServer) => s.errors.map((args) => args.map((a) => util.inspect(a, { depth: 10 })).join(' ')).join('\n');

// ── server-resilience ──────────────────────────────────────────────────────

describe('TMDB credentials never appear in server logs', () => {
  it('the client throws a redacted error that keeps the status', async () => {
    for (const status of [undefined, 404, 500]) {
      const err = await failingRealClient(status).get('/movie/1').then(() => null, (e: unknown) => e);
      assert.ok(err instanceof TmdbRequestError);
      assert.equal(tmdbErrorStatus(err), status);
      assert.ok(!util.inspect(err, { depth: 10, showHidden: true }).includes(SECRET));
    }
  });

  it('TMDB outage during search: 502, key not logged', async () => {
    const s = await start({ tmdbApiKey: SECRET, tmdb: failingRealClient() });
    assert.equal((await request(s.baseUrl, '/api/tmdb/search?query=x')).status, 502);
    assert.ok(s.errors.length > 0);
    assert.ok(!logged(s).includes(SECRET));
  });

  it('TMDB 500 during import: 502, key not logged', async () => {
    const s = await start({ tmdbApiKey: SECRET, tmdb: failingRealClient(500) });
    assert.equal((await postJson(s.baseUrl, '/api/tmdb/import', { movieId: 77 })).status, 502);
    assert.ok(s.errors.length > 0);
    assert.ok(!logged(s).includes(SECRET));
  });

  it('TMDB 404 during import is still 404', async () => {
    const s = await start({ tmdbApiKey: SECRET, tmdb: failingRealClient(404) });
    assert.equal((await postJson(s.baseUrl, '/api/tmdb/import', { movieId: 77 })).status, 404);
  });
});

describe('Request handler failures do not crash the server', () => {
  for (const [label, body] of [['null', null], ['an HTML page', '<html>proxy login</html>'], ['a title-less object', { runtime: 90 }]] as const) {
    it(`a TMDB details body that is ${label} is a 502 and stores nothing`, async () => {
      let details: unknown = body;
      const s = await start({ tmdbApiKey: 'k', tmdb: stubTmdb({ '/movie/77': () => details }) });
      const before = fs.readFileSync(s.csvPath, 'utf8');
      const res = await postJson(s.baseUrl, '/api/tmdb/import', { movieId: 77 });
      assert.equal(res.status, 502);
      assert.equal(fs.readFileSync(s.csvPath, 'utf8'), before);
      assert.equal((await request(s.baseUrl, '/api/health')).status, 200);
      // Not remembered as imported: once TMDB answers properly the import goes through.
      details = tmdbDetails(77);
      assert.equal((await postJson(s.baseUrl, '/api/tmdb/import', { movieId: 77 })).status, 201);
    });
  }

  it('a null credits part still imports, with no director or cast', async () => {
    const s = await start({ tmdbApiKey: 'k', tmdb: stubTmdb({ '/movie/77': tmdbDetails(77, { credits: null }) }) });
    const res = await postJson<MovieJson>(s.baseUrl, '/api/tmdb/import', { movieId: 77 });
    assert.equal(res.status, 201);
    assert.equal(res.body.Name, 'Movie 77');
    assert.equal(res.body.Director, '');
    assert.equal(res.body['Actors/Actresses'], '');
  });

  it('an unexpected throw in a handler is a generic 500 and the server keeps serving', async () => {
    // A non-array `genres` throws while building the row, outside every route-level catch.
    const s = await start({ tmdbApiKey: 'k', tmdb: stubTmdb({ '/movie/78': tmdbDetails(78, { genres: 'oops' }) }) });
    const res = await postJson<{ error: string }>(s.baseUrl, '/api/tmdb/import', { movieId: 78 });
    assert.equal(res.status, 500);
    assert.deepEqual(res.body, { error: 'Internal server error' });
    assert.equal((await request(s.baseUrl, '/api/health')).status, 200);
    // inFlightImports was released: a retry is a fresh attempt, not a 409.
    assert.equal((await postJson(s.baseUrl, '/api/tmdb/import', { movieId: 78 })).status, 500);
    // Logged as one line of text, never the error object.
    const unhandled = s.errors.filter((args) => args[0] === 'Unhandled error:');
    assert.ok(unhandled.length > 0);
    for (const args of unhandled) {
      assert.equal(args.length, 2);
      assert.equal(typeof args[1], 'string');
      assert.ok(!String(args[1]).includes('\n'));
    }
  });
});

// ── catalog-persistence additions ──────────────────────────────────────────

const DUP_HEADER = HEADER.replace('Release Date', 'Movie ID');

describe('Ambiguous file headers never cause data loss', () => {
  it('refuses delete and import while the header repeats a column, then recovers once repaired', async () => {
    const s = await start({ tmdbApiKey: 'k', tmdb: stubTmdb() });
    const bad = [DUP_HEADER, csvRow('1', 'One'), csvRow('2', 'Two')].join('\n') + '\n';
    fs.writeFileSync(s.csvPath, bad, 'utf8');

    assert.equal((await request(s.baseUrl, '/api/movies/1', { method: 'DELETE' })).status, 500);
    assert.equal((await postJson(s.baseUrl, '/api/tmdb/import', { movieId: 603 })).status, 500);
    assert.equal(fs.readFileSync(s.csvPath, 'utf8'), bad);
    assert.ok(s.errors.some((args) => String(args[1]).includes('"Movie ID"')));

    fs.writeFileSync(s.csvPath, [HEADER, csvRow('1', 'One'), csvRow('2', 'Two')].join('\n') + '\n', 'utf8');
    assert.equal((await request(s.baseUrl, '/api/movies/1', { method: 'DELETE' })).status, 200);
    assert.deepEqual(await ids(s), ['2']);
  });

  it('a duplicate header at boot never gets rewritten', async () => {
    const first = await start();
    const bad = [DUP_HEADER, csvRow('1', 'One')].join('\n') + '\n';
    fs.writeFileSync(first.csvPath, bad, 'utf8');
    const s = await start({ dir: first.dir });
    assert.equal((await request(s.baseUrl, '/api/movies/1', { method: 'DELETE' })).status, 500);
    assert.equal(fs.readFileSync(s.csvPath, 'utf8'), bad);
  });
});

// ── harden-server-entry: startup load failures are visible ─────────────────

describe('Startup load failures are visible', () => {
  it('a failed boot load reports an error instead of an empty catalogue, and recovers once fixed', async () => {
    const first = await start();
    fs.writeFileSync(first.csvPath, [DUP_HEADER, csvRow('1', 'One')].join('\n') + '\n', 'utf8');
    const s = await start({ dir: first.dir, tmdbApiKey: 'k', tmdb: stubTmdb() });

    const health = await request<{ status: string }>(s.baseUrl, '/api/health');
    assert.equal(health.body.status, 'error');
    const list = await request<{ error: string }>(s.baseUrl, '/api/movies');
    assert.equal(list.status, 500);
    assert.deepEqual(list.body, { error: 'Catalogue file could not be loaded; see server log' });
    assert.equal((await request(s.baseUrl, '/api/movies/1')).status, 500);
    assert.equal((await request(s.baseUrl, '/api/tmdb/search?query=x')).status, 500);

    fs.writeFileSync(s.csvPath, [HEADER, csvRow('1', 'One'), csvRow('2', 'Two')].join('\n') + '\n', 'utf8');
    const fixed = await request<MovieJson[]>(s.baseUrl, '/api/movies');
    assert.equal(fixed.status, 200);
    assert.deepEqual(fixed.body.map((m) => m['Movie ID']), ['1', '2']);
    assert.equal((await request<{ status: string }>(s.baseUrl, '/api/health')).body.status, 'ok');
  });

  it('a broken file deleted after a failed boot recovers to an empty catalogue', async () => {
    const first = await start();
    fs.writeFileSync(first.csvPath, [DUP_HEADER, csvRow('1', 'One')].join('\n') + '\n', 'utf8');
    const s = await start({ dir: first.dir });
    assert.equal((await request<{ status: string }>(s.baseUrl, '/api/health')).body.status, 'error');
    fs.rmSync(s.csvPath);
    const list = await request<MovieJson[]>(s.baseUrl, '/api/movies');
    assert.equal(list.status, 200);
    assert.deepEqual(list.body, []);
    assert.equal((await request<{ status: string }>(s.baseUrl, '/api/health')).body.status, 'ok');
  });

  it('a boot failure with a non-Error value is logged by name, not as undefined', async () => {
    const s = await start({ onBeforeLoad: () => Promise.reject('disk on fire') });
    const line = s.errors.find((args) => args[0] === 'Failed to load CSV:');
    assert.deepEqual(line, ['Failed to load CSV:', 'disk on fire']);
    assert.equal((await request<{ status: string }>(s.baseUrl, '/api/health')).body.status, 'error');
  });

  it('a missing file is still an empty catalogue, not an error', async () => {
    const first = await start();
    fs.rmSync(first.csvPath);
    const s = await start({ dir: first.dir });
    assert.equal((await request<{ status: string }>(s.baseUrl, '/api/health')).body.status, 'ok');
    const list = await request<MovieJson[]>(s.baseUrl, '/api/movies');
    assert.equal(list.status, 200);
    assert.deepEqual(list.body, []);
  });
});

describe('drain() waits for in-progress catalogue operations', () => {
  it('resolves only after an in-flight delete has finished writing', async () => {
    const gate = deferred();
    const atRename = reached();
    let renamed = false;
    const s = await start({
      fsHooks: { rename: async (a, b) => { atRename.hit(); await gate.promise; await fs.promises.rename(a, b); renamed = true; } },
    });
    const del = request(s.baseUrl, '/api/movies/1', { method: 'DELETE' });
    await atRename.promise; // the delete is inside the queue, holding the rename
    const drainDone = s.drain();
    assert.equal(await isPending(drainDone), true, 'drain must wait for the queued delete');
    gate.resolve();
    await drainDone;
    assert.equal(renamed, true);
    assert.equal((await del).status, 200);
    assert.ok(!(await ids(s)).includes('1'));
  });
});

describe('Catalogue validators are unique across server restarts', () => {
  it('an ETag from an earlier process does not produce a 304', async () => {
    const a = await start();
    const etagA = (await request(a.baseUrl, '/api/movies')).headers.get('etag');
    assert.ok(etagA);
    assert.equal((await request(a.baseUrl, '/api/movies', { headers: { 'if-none-match': etagA } })).status, 304);

    const b = await start({ dir: a.dir });
    const res = await request<MovieJson[]>(b.baseUrl, '/api/movies', { headers: { 'if-none-match': etagA } });
    assert.equal(res.status, 200);
    assert.notEqual(res.headers.get('etag'), etagA);
  });
});

/**
 * fsHooks.stat that runs `onCall(n)` before the n-th stat after `arm()`. `onCall` returns true (or
 * throws) when it acted; those call numbers land in `fired`, so a test can assert its fault really
 * happened instead of passing with nothing tested if the server's stat order changes.
 */
function armedStat(onCall: (n: number, p: string) => boolean | Promise<boolean>) {
  let armed = false;
  let n = 0;
  const fired: number[] = [];
  const stat: FsHooks['stat'] = async (p) => {
    if (armed) {
      const k = ++n;
      try {
        if (await onCall(k, p)) fired.push(k);
      } catch (err) {
        fired.push(k);
        throw err;
      }
    }
    return fs.promises.stat(p);
  };
  return { stat, fired, calls: () => n, arm: () => { armed = true; n = 0; fired.length = 0; } };
}

describe('Deletes do not overwrite concurrent external writes', () => {
  it('an append that lands during the rewrite survives the delete', async () => {
    // Delete stats: #1 reloadIfChanged, #2 the pre-rename check. Appending just before #2 is
    // exactly an external write landing after the delete read the file.
    let renames = 0;
    const hooks = armedStat((n, p) => {
      if (n !== 2) return false;
      fs.appendFileSync(p, csvRow('9001', 'External') + '\n');
      return true;
    });
    const s = await start({
      fsHooks: { stat: hooks.stat, rename: async (a, b) => { renames++; await fs.promises.rename(a, b); } },
    });
    hooks.arm();
    assert.equal((await request(s.baseUrl, '/api/movies/1', { method: 'DELETE' })).status, 200);
    const stored = await ids(s);
    assert.ok(stored.includes('9001'), 'externally appended row kept');
    assert.ok(!stored.includes('1'), 'deleted movie gone');
    assert.deepEqual(hooks.fired, [2], 'the external append landed at the pre-rename check');
    assert.equal(renames, 1, 'the stale rewrite was never renamed into place');
    // A retry happened: after the failed check, a reload and a second pre-rename check ran.
    assert.ok(hooks.calls() >= 4, `expected a reload + retry after the fault, saw ${hooks.calls()} stats`);
  });

  it('gives up after three changed-file retries: 500, nothing renamed, every row kept', async () => {
    // Another writer appends before every stat, so every pre-rename check sees a changed file.
    let writing = false;
    let external = 0;
    let renames = 0;
    const hooks = armedStat((_n, p) => {
      if (!writing) return false;
      fs.appendFileSync(p, csvRow(String(9100 + ++external), 'External') + '\n');
      return true;
    });
    const s = await start({
      fsHooks: { stat: hooks.stat, rename: async (a, b) => { renames++; await fs.promises.rename(a, b); } },
    });
    hooks.arm();
    writing = true;
    const res = await request(s.baseUrl, '/api/movies/1', { method: 'DELETE' });
    writing = false;
    assert.equal(res.status, 500);
    assert.deepEqual(res.body, { error: 'Failed to delete movie' });
    assert.ok(external >= 3, `the file changed before each of the three attempts (${external} external appends)`);
    assert.equal(renames, 0, 'no stale rewrite was renamed into place');
    const stored = await ids(s);
    assert.ok(stored.includes('1'), 'the movie was not deleted');
    for (let i = 1; i <= external; i++) assert.ok(stored.includes(String(9100 + i)), `external row ${9100 + i} kept`);
    assert.deepEqual(fs.readdirSync(s.dir).filter((f) => f.endsWith('.tmp')), [], 'no temp file left');
    assert.ok(s.errors.some((args) => String(args[0]).startsWith('Failed to rewrite CSV after delete')), 'the failure was logged');
  });
});

describe('Transient file locks do not fail mutations', () => {
  const noWait = async () => undefined;
  const tmpFiles = (s: TestServer) => fs.readdirSync(s.dir).filter((f) => f.endsWith('.tmp'));

  it('one EBUSY on rename is retried and the delete succeeds', async () => {
    let calls = 0;
    const s = await start({
      fsHooks: { sleep: noWait, rename: async (a, b) => { if (calls++ === 0) throw errnoError('EBUSY'); await fs.promises.rename(a, b); } },
    });
    assert.equal((await request(s.baseUrl, '/api/movies/1', { method: 'DELETE' })).status, 200);
    assert.equal(calls, 2);
    assert.ok(!(await ids(s)).includes('1'));
  });

  it('a persistent EPERM fails with a storage error and leaves no temp file', async () => {
    let calls = 0;
    const s = await start({ fsHooks: { sleep: noWait, rename: async () => { calls++; throw errnoError('EPERM'); } } });
    const before = fs.readFileSync(s.csvPath, 'utf8');
    assert.equal((await request(s.baseUrl, '/api/movies/1', { method: 'DELETE' })).status, 500);
    assert.equal(calls, 5);
    assert.equal(fs.readFileSync(s.csvPath, 'utf8'), before);
    assert.deepEqual(tmpFiles(s), []);
  });

  it('a non-lock error is not retried', async () => {
    let calls = 0;
    const s = await start({ fsHooks: { rename: async () => { calls++; throw errnoError('ENOENT'); } } });
    assert.equal((await request(s.baseUrl, '/api/movies/1', { method: 'DELETE' })).status, 500);
    assert.equal(calls, 1);
  });
});

describe('Committed writes are reported as successful', () => {
  it('a failing stat after the append still returns 201, and the next list re-reads the file', async () => {
    // Import stats: #1 the fast-path reloadForRead, #2 reloadIfChanged in the queue,
    // #3 appendMovieToCsv's size check, #4 markWritten.
    const hooks = armedStat((n) => { if (n === 4) throw errnoError('EBUSY'); return false; });
    const s = await start({ tmdbApiKey: 'k', tmdb: stubTmdb(), fsHooks: { stat: hooks.stat } });
    hooks.arm();
    assert.equal((await postJson(s.baseUrl, '/api/tmdb/import', { movieId: 603 })).status, 201);
    assert.deepEqual(hooks.fired, [4], 'the stat after the append (markWritten) failed');
    assert.ok(s.errors.some((args) => String(args[0]).startsWith('Could not stat CSV after write')), 'the failed stat was logged');
    const list = await request<MovieJson[]>(s.baseUrl, '/api/movies');
    assert.equal(list.body.filter((m) => m['Movie ID'] === '603').length, 1);
    assert.ok((await ids(s)).includes('603'));
  });

  it('a failing stat of the written file still lets a delete return 200, and the next read reloads the file', async () => {
    // The rewrite takes its fingerprint from the temp file just before the rename (B298); fail that stat.
    const hooks = armedStat((_n, p) => {
      if (!p.endsWith('.tmp')) return false;
      throw errnoError('EBUSY');
    });
    const s = await start({ fsHooks: { stat: hooks.stat } });
    hooks.arm();
    assert.equal((await request(s.baseUrl, '/api/movies/1', { method: 'DELETE' })).status, 200);
    assert.equal(hooks.fired.length, 1, 'the stat of the written temp file failed');
    assert.ok(s.errors.some((args) => String(args[0]).startsWith('Could not stat CSV after write')), 'the failed stat was logged');

    // With no fingerprint the next read re-reads the file (stat, queued stat, reload stat); the one after only stats.
    const before = hooks.calls();
    const first = await request<MovieJson[]>(s.baseUrl, '/api/movies');
    const afterFirst = hooks.calls();
    const second = await request<MovieJson[]>(s.baseUrl, '/api/movies');
    assert.ok(afterFirst - before >= 2, `the first read reloaded (${afterFirst - before} stats)`);
    assert.equal(hooks.calls() - afterFirst, 1, 'the second read only checked the fingerprint');
    assert.ok(!first.body.some((m) => m['Movie ID'] === '1'), 'the deleted movie stays deleted');
    assert.equal(first.headers.get('etag'), second.headers.get('etag'));
  });
});

describe('A write by another program next to an app write is never absorbed (B298)', () => {
  const external = (p: string, id: string) => fs.appendFileSync(p, csvRow(id, 'External') + '\n');

  it('an append landing between an import and its closing stat is listed, and survives a later delete', async () => {
    // Import stats: #1 the fast-path reloadForRead, #2 reloadIfChanged, #3 the append's size check, #4 the closing stat.
    const hooks = armedStat((n, p) => {
      if (n !== 4) return false;
      external(p, '9201');
      return true;
    });
    const s = await start({ tmdbApiKey: 'k', tmdb: stubTmdb(), fsHooks: { stat: hooks.stat } });
    hooks.arm();
    assert.equal((await postJson(s.baseUrl, '/api/tmdb/import', { movieId: 603 })).status, 201);
    assert.deepEqual(hooks.fired, [4], 'the external append landed before the closing stat');
    const listed = (await request<MovieJson[]>(s.baseUrl, '/api/movies')).body.map((m) => m['Movie ID']);
    assert.ok(listed.includes('9201') && listed.includes('603'), `listed: ${listed.join(', ')}`);
    assert.equal((await request(s.baseUrl, '/api/movies/1', { method: 'DELETE' })).status, 200);
    assert.ok((await ids(s)).includes('9201'), 'the external row is still in the file after a rewrite');
  });

  it('an append landing between an import\'s size check and its own append is listed', async () => {
    let fired = 0;
    const s = await start({
      tmdbApiKey: 'k',
      tmdb: stubTmdb(),
      fsHooks: {
        appendFile: async (p, data) => {
          fired++;
          external(p, '9202');
          await fs.promises.appendFile(p, data, 'utf-8');
        },
      },
    });
    assert.equal((await postJson(s.baseUrl, '/api/tmdb/import', { movieId: 603 })).status, 201);
    assert.equal(fired, 1);
    const listed = (await request<MovieJson[]>(s.baseUrl, '/api/movies')).body.map((m) => m['Movie ID']);
    assert.ok(listed.includes('9202') && listed.includes('603'), `listed: ${listed.join(', ')}`);
  });

  it('an append landing right after a delete\'s rename is listed, and survives the next delete', async () => {
    let fired = 0;
    const s = await start({
      fsHooks: {
        rename: async (a, b) => {
          await fs.promises.rename(a, b);
          if (fired++ === 0) external(b, '9203');
        },
      },
    });
    assert.equal((await request(s.baseUrl, '/api/movies/1', { method: 'DELETE' })).status, 200);
    const listed = (await request<MovieJson[]>(s.baseUrl, '/api/movies')).body.map((m) => m['Movie ID']);
    assert.ok(listed.includes('9203') && !listed.includes('1'), `listed: ${listed.join(', ')}`);
    assert.equal((await request(s.baseUrl, '/api/movies/2', { method: 'DELETE' })).status, 200);
    const stored = await ids(s);
    assert.ok(stored.includes('9203') && !stored.includes('2'), `the external row survived the second rewrite: ${stored.join(', ')}`);
  });
});

describe('Read-only routes reflect the current catalogue file', () => {
  it('get by id sees a row an external tool appended', async () => {
    const s = await start();
    fs.appendFileSync(s.csvPath, csvRow('9002', 'Ext') + '\n');
    const res = await request<MovieJson>(s.baseUrl, '/api/movies/9002');
    assert.equal(res.status, 200);
    assert.equal(res.body.Name, 'Ext');
  });

  it('search marks an externally appended movie as already imported', async () => {
    const tmdb = stubTmdb({ '/search/movie': { results: [{ id: 9003, title: 'Ext' }] } });
    const s = await start({ tmdbApiKey: 'k', tmdb });
    fs.appendFileSync(s.csvPath, csvRow('9003', 'Ext') + '\n');
    const res = await request<{ results: { alreadyImported: boolean }[] }>(s.baseUrl, '/api/tmdb/search?query=ext');
    assert.equal(res.body.results[0].alreadyImported, true);
  });

  it('search during startup is 503', async () => {
    const gate = deferred();
    const s = await start({ tmdbApiKey: 'k', tmdb: stubTmdb(), onBeforeLoad: () => gate.promise, waitForReady: false });
    assert.equal((await request(s.baseUrl, '/api/tmdb/search?query=x')).status, 503);
    gate.resolve();
    await s.ready;
  });

  it('actor results list each movie once, most popular first', async () => {
    const tmdb = stubTmdb({
      '/search/person': { results: [{ id: 7 }] },
      '/person/7/movie_credits': { cast: [
        { id: 1, title: 'Low', popularity: 1 },
        { id: 2, title: 'High', popularity: 50 },
        { id: 1, title: 'Low', popularity: 1 },
        { id: 3, title: 'Unknown' },
      ] },
    });
    const s = await start({ tmdbApiKey: 'k', tmdb });
    const res = await request<{ results: { id: number }[] }>(s.baseUrl, '/api/tmdb/search?actor=someone');
    assert.deepEqual(res.body.results.map((r) => r.id), [2, 1, 3]);
  });
});
