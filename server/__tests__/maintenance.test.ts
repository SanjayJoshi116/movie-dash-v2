// Coverage for the catalogue-maintenance spec: refresh from TMDB and bulk delete.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  serverPool, postJson, request, readCsvRows, stubTmdb, tmdbDetails, tmdbError, csvRow, HEADER, EXTENDED_VALUES,
  type TestServer,
} from './helpers';
import { REFRESH_MAX, REFRESH_CONCURRENCY } from '../routes/tmdb';
import { BULK_DELETE_MAX } from '../routes/catalogue';
import { mergeRefreshed, type ImportRow } from '../tmdbRow';
import { NEW_FILE_COLUMNS } from '../catalogueStore';
import type { Movie } from '../../src/types/movie';
import type { BulkDeleteResponse, RefreshResponse } from '../../src/types/api';

type MovieJson = Record<string, string>;

const start = serverPool();

/** A catalogue with a user column the import doesn't know, and a stored revenue of 500. */
const NOTES_HEADER = `${HEADER},My Notes`;
const notesRow = (id: string, name: string) => `${csvRow(id, name).replace(',0,0,1,7,10,', ',500,0,1,7.1,10,')},keep ${id}`;

async function withRows(s: TestServer, ids: string[]): Promise<void> {
  fs.writeFileSync(s.csvPath, [NOTES_HEADER, ...ids.map((id) => notesRow(id, `Movie ${id}`))].join('\n') + '\n', 'utf8');
}

/** Counts renames (one per full rewrite) while doing the real thing. */
function countingRename() {
  let calls = 0;
  return {
    calls: () => calls,
    rename: async (from: string, to: string) => { calls++; await fs.promises.rename(from, to); },
  };
}

describe('Movies can be refreshed from TMDB', () => {
  it('updates TMDB values in place, keeps user columns and position, in one rewrite', async () => {
    const renames = countingRename();
    const tmdb = stubTmdb({ '/movie/604': tmdbDetails(604, { vote_average: 7.4, title: 'New Title' }) });
    const s = await start({ tmdbApiKey: 'k', tmdb, fsHooks: { rename: renames.rename } });
    await withRows(s, ['603', '604', '605']);
    const res = await postJson<RefreshResponse>(s.baseUrl, '/api/movies/refresh', { ids: ['604', '605'] });
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.results, [{ id: '604', status: 'refreshed' }, { id: '605', status: 'refreshed' }]);
    assert.equal(renames.calls(), 1);
    const rows = await readCsvRows(s.csvPath);
    assert.deepEqual(rows.map((r) => r['Movie ID']), ['603', '604', '605']);
    assert.equal(rows[1]['Vote Average'], '7.4');
    assert.equal(rows[1].Name, 'New Title');
    assert.equal(rows[1]['My Notes'], 'keep 604');
    assert.equal(rows[1]['Keywords/Tags'], 'heist, new york');
    assert.equal(rows[0]['Vote Average'], '7.1', 'unlisted rows are untouched');
    const served = (await request<MovieJson>(s.baseUrl, '/api/movies/604')).body;
    assert.equal(served['Vote Average'], '7.4');
  });

  it('fills blank extended columns, never touches Date Added, and adds no column', async () => {
    const header = NEW_FILE_COLUMNS.join(',');
    const blankRow = (id: string, cells: Record<string, string>) =>
      NEW_FILE_COLUMNS.map((c) => (c === 'Movie ID' ? id : c === 'Name' ? `Movie ${id}` : cells[c] ?? '')).join(',');
    const tmdb = stubTmdb({ '/movie/604': tmdbDetails(604, { 'watch/providers': { results: {} } }) });
    const s = await start({ tmdbApiKey: 'k', tmdb });
    fs.writeFileSync(s.csvPath, [
      header,
      blankRow('603', { 'Date Added': '2026-12-01 19:28' }),
      blankRow('604', { 'Streaming (IN)': 'Old Service' }),
    ].join('\n') + '\n', 'utf8');
    assert.equal((await postJson(s.baseUrl, '/api/movies/refresh', { ids: ['603', '604'] })).status, 200);
    assert.equal(fs.readFileSync(s.csvPath, 'utf8').split('\n')[0], header);
    const [first, second] = await readCsvRows(s.csvPath);
    for (const [column, value] of Object.entries(EXTENDED_VALUES)) assert.equal(first[column], value, column);
    assert.equal(first['Date Added'], '2026-12-01 19:28');
    assert.equal(second['Date Added'], '', 'an empty Date Added stays empty');
    assert.equal(second['Streaming (IN)'], 'Old Service', 'no provider on TMDB keeps the stored value');
    assert.equal(second['Trailer URL'], EXTENDED_VALUES['Trailer URL']);
  });

  it('a value TMDB no longer reports does not erase the stored one', async () => {
    const s = await start({ tmdbApiKey: 'k', tmdb: stubTmdb({ '/movie/603': tmdbDetails(603, { revenue: null, poster_path: null }) }) });
    await withRows(s, ['603']);
    assert.equal((await postJson(s.baseUrl, '/api/movies/refresh', { ids: ['603'] })).status, 200);
    const [row] = await readCsvRows(s.csvPath);
    assert.equal(row['Box Office Revenue'], '500');
  });

  it('partial failure: the failed id is reported and its row unchanged', async () => {
    const tmdb = stubTmdb({ '/movie/604': tmdbError(500), '/movie/605': tmdbError(404) });
    const s = await start({ tmdbApiKey: 'k', tmdb });
    await withRows(s, ['603', '604', '605']);
    const before = (await readCsvRows(s.csvPath))[1];
    const res = await postJson<RefreshResponse>(s.baseUrl, '/api/movies/refresh', { ids: ['603', '604', '605', '999'] });
    assert.deepEqual(res.body.results.map((r) => r.status), ['refreshed', 'failed', 'not_found', 'not_found']);
    assert.deepEqual((await readCsvRows(s.csvPath))[1], before);
    assert.ok(!tmdb.calls.some((c) => c.path === '/movie/999'), 'ids not in the catalogue cost no TMDB call');
  });

  it('nothing refreshed: no rewrite', async () => {
    const renames = countingRename();
    const s = await start({ tmdbApiKey: 'k', tmdb: stubTmdb({ '/movie/603': tmdbError(500) }), fsHooks: { rename: renames.rename } });
    await withRows(s, ['603']);
    const res = await postJson<RefreshResponse>(s.baseUrl, '/api/movies/refresh', { ids: ['603'] });
    assert.deepEqual(res.body.results, [{ id: '603', status: 'failed' }]);
    assert.equal(renames.calls(), 0);
  });

  it(`more than ${REFRESH_MAX} ids, or a bad list, is a 400 and fetches nothing`, async () => {
    const tmdb = stubTmdb();
    const s = await start({ tmdbApiKey: 'k', tmdb });
    const tooMany = Array.from({ length: REFRESH_MAX + 1 }, (_, i) => String(i + 1));
    for (const body of [{ ids: tooMany }, { ids: [] }, { ids: [603] }, { ids: ['x'.repeat(33)] }, {}]) {
      assert.equal((await postJson(s.baseUrl, '/api/movies/refresh', body)).status, 400, JSON.stringify(body).slice(0, 40));
    }
    assert.equal(tmdb.calls.length, 0);
  });

  it(`keeps at most ${REFRESH_CONCURRENCY} TMDB requests in flight`, async () => {
    let inFlight = 0;
    let peak = 0;
    const ids = Array.from({ length: 10 }, (_, i) => String(600 + i));
    const routes = Object.fromEntries(ids.map((id) => [`/movie/${id}`, async () => {
      peak = Math.max(peak, ++inFlight);
      await new Promise((r) => setTimeout(r, 5));
      inFlight--;
      return tmdbDetails(Number(id));
    }]));
    const s = await start({ tmdbApiKey: 'k', tmdb: stubTmdb(routes) });
    await withRows(s, ids);
    const res = await postJson<RefreshResponse>(s.baseUrl, '/api/movies/refresh', { ids });
    assert.ok(res.body.results.every((r) => r.status === 'refreshed'));
    assert.ok(peak <= REFRESH_CONCURRENCY && peak > 1, `peak ${peak}`);
  });

  it('redoes the merge when another writer changes the file mid-rewrite, keeping its row', async () => {
    let fired = false;
    const s = await start({
      tmdbApiKey: 'k',
      tmdb: stubTmdb({ '/movie/603': tmdbDetails(603, { vote_average: 9.1 }) }),
      fsHooks: {
        // The pre-rewrite backup runs after the queued reload and before the fingerprint check.
        copyFile: async (from, to) => {
          if (!fired) {
            fired = true;
            fs.appendFileSync(from, notesRow('700', 'External') + '\n');
          }
          await fs.promises.copyFile(from, to);
        },
      },
    });
    await withRows(s, ['603']);
    const res = await postJson<RefreshResponse>(s.baseUrl, '/api/movies/refresh', { ids: ['603'] });
    assert.ok(fired);
    assert.deepEqual(res.body.results, [{ id: '603', status: 'refreshed' }]);
    const rows = await readCsvRows(s.csvPath);
    assert.deepEqual(rows.map((r) => r['Movie ID']), ['603', '700']);
    assert.equal(rows[0]['Vote Average'], '9.1');
  });

  it('503 without an API key', async () => {
    const s = await start({ tmdb: stubTmdb() });
    assert.equal((await postJson(s.baseUrl, '/api/movies/refresh', { ids: ['1'] })).status, 503);
  });

  it('mergeRefreshed keeps the stored keys exactly, and never changes Movie ID', () => {
    const stored = { 'Movie ID': '1', Name: 'Old', 'Vote Average': '7', 'My Notes': 'x' } as unknown as Movie;
    const fetched = { 'Movie ID': '2', Name: 'New', 'Vote Average': '', 'Keywords/Tags': 'k' } as unknown as ImportRow;
    assert.deepEqual(mergeRefreshed(stored, fetched), { 'Movie ID': '1', Name: 'New', 'Vote Average': '7', 'My Notes': 'x' });
  });
});

describe('Many movies can be deleted at once', () => {
  it('removes every row with the listed ids in one rewrite and reports missing ids', async () => {
    const renames = countingRename();
    const s = await start({ fsHooks: { rename: renames.rename } });
    fs.writeFileSync(s.csvPath, [HEADER, csvRow('1', 'A'), csvRow('2', 'B'), csvRow('2', 'B again'), csvRow('3', 'C')].join('\n') + '\n', 'utf8');
    const res = await postJson<BulkDeleteResponse>(s.baseUrl, '/api/movies/bulk-delete', { ids: ['2', '3', '9', '2'] });
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { deleted: ['2', '3'], missing: ['9'] });
    assert.equal(renames.calls(), 1);
    assert.deepEqual((await readCsvRows(s.csvPath)).map((r) => r['Movie ID']), ['1']);
    // B318: bulk rows skip the Undo trash (their recovery is the pinned backup).
    assert.equal((await request(s.baseUrl, '/api/movies/3/restore', { method: 'POST' })).status, 404);
  });

  it('a big bulk delete leaves a single delete\'s Undo in the trash (B318)', async () => {
    const s = await start();
    const ids = Array.from({ length: 30 }, (_, i) => String(100 + i));
    fs.writeFileSync(s.csvPath, [HEADER, csvRow('1', 'Single'), ...ids.map((id) => csvRow(id, `Bulk ${id}`))].join('\n') + '\n', 'utf8');
    assert.equal((await request(s.baseUrl, '/api/movies/1', { method: 'DELETE' })).status, 200);
    assert.equal((await postJson(s.baseUrl, '/api/movies/bulk-delete', { ids })).status, 200);
    assert.equal((await request(s.baseUrl, '/api/movies/1/restore', { method: 'POST' })).status, 201);
  });

  it('a bulk delete drops an older Undo entry for the same id, so Undo can\'t bring back a stale row', async () => {
    const s = await start();
    fs.writeFileSync(s.csvPath, [HEADER, csvRow('1', 'Old')].join('\n') + '\n', 'utf8');
    assert.equal((await request(s.baseUrl, '/api/movies/1', { method: 'DELETE' })).status, 200);
    fs.writeFileSync(s.csvPath, [HEADER, csvRow('1', 'Re-imported')].join('\n') + '\n', 'utf8');
    assert.equal((await postJson(s.baseUrl, '/api/movies/bulk-delete', { ids: ['1'] })).status, 200);
    assert.equal((await request(s.baseUrl, '/api/movies/1/restore', { method: 'POST' })).status, 404);
  });

  it('nothing to delete: no rewrite', async () => {
    const renames = countingRename();
    const s = await start({ fsHooks: { rename: renames.rename } });
    const res = await postJson<BulkDeleteResponse>(s.baseUrl, '/api/movies/bulk-delete', { ids: ['999'] });
    assert.deepEqual(res.body, { deleted: [], missing: ['999'] });
    assert.equal(renames.calls(), 0);
  });

  it('a failed rewrite removes nothing', async () => {
    const s = await start({ fsHooks: { rename: async () => { throw Object.assign(new Error('EACCES'), { code: 'EACCES' }); }, sleep: async () => undefined } });
    const before = fs.readFileSync(s.csvPath, 'utf8');
    const res = await postJson(s.baseUrl, '/api/movies/bulk-delete', { ids: ['1', '2'] });
    assert.equal(res.status, 500);
    assert.deepEqual(res.body, { error: 'Failed to delete movies' });
    assert.equal(fs.readFileSync(s.csvPath, 'utf8'), before);
    assert.equal((await request<MovieJson[]>(s.baseUrl, '/api/movies')).body.length, 5);
  });

  it(`more than ${BULK_DELETE_MAX} ids is a 400`, async () => {
    const s = await start();
    const ids = Array.from({ length: BULK_DELETE_MAX + 1 }, (_, i) => String(i + 1));
    assert.equal((await postJson(s.baseUrl, '/api/movies/bulk-delete', { ids })).status, 400);
  });
});
