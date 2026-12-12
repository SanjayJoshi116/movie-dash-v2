// Coverage for the catalogue-recovery spec (catalogue-safety-net): backups before rewrites, the raw
// file download, and undo for delete.
import { describe, it, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { serverPool, request, postJson, stubTmdb, errnoError, csvRow, HEADER, BOM, FIXTURES } from './helpers';
import { BACKUP_DIR, BACKUPS_KEPT, PINNED_BACKUPS_KEPT } from '../catalogueStore';
import type { ApiError } from '../../src/types/api';

type MovieJson = Record<string, string>;

const start = serverPool();

// Servers started on a dir the test made itself don't remove it on close.
const ownDirs: string[] = [];
after(() => { for (const d of ownDirs) fs.rmSync(d, { recursive: true, force: true }); });
function dirWith(content: string | null): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'movie-dash-recovery-'));
  ownDirs.push(dir);
  if (content !== null) fs.writeFileSync(path.join(dir, 'movies.csv'), content, 'utf8');
  return dir;
}

const backups = (dir: string): string[] => {
  const bdir = path.join(dir, BACKUP_DIR);
  return fs.existsSync(bdir) ? fs.readdirSync(bdir).sort() : [];
};
// Rows stay MovieJson: `Movie` (DeleteResponse/RestoreResponse) doesn't name the extended columns read below.
const del = (baseUrl: string, id: string) => request<MovieJson>(baseUrl, `/api/movies/${id}`, { method: 'DELETE' });
const restore = (baseUrl: string, id: string) => request<MovieJson>(baseUrl, `/api/movies/${id}/restore`, { method: 'POST' });

describe('Full rewrites are preceded by a backup', () => {
  it('a delete leaves a byte-identical copy of the previous file', async () => {
    const s = await start();
    const before = fs.readFileSync(s.csvPath);
    assert.equal((await del(s.baseUrl, '1')).status, 200);
    const names = backups(s.dir);
    assert.equal(names.length, 1);
    assert.match(names[0], /^movies\.\d{8}-\d{6}-\d{3}\.csv$/);
    assert.deepEqual(fs.readFileSync(path.join(s.dir, BACKUP_DIR, names[0])), before);
  });

  it(`keeps only the newest ${BACKUPS_KEPT}, and leaves files it didn't write alone`, async () => {
    const s = await start();
    const bdir = path.join(s.dir, BACKUP_DIR);
    fs.mkdirSync(bdir);
    const old = Array.from({ length: BACKUPS_KEPT }, (_, i) => `movies.2020010${i + 1}-000000-000.csv`);
    for (const n of old) fs.writeFileSync(path.join(bdir, n), 'old');
    fs.writeFileSync(path.join(bdir, 'my-notes.csv'), 'mine');
    assert.equal((await del(s.baseUrl, '1')).status, 200);
    const names = backups(s.dir);
    assert.ok(!names.includes(old[0]), 'oldest backup pruned');
    assert.ok(names.includes('my-notes.csv'));
    assert.equal(names.filter((n) => n.startsWith('movies.')).length, BACKUPS_KEPT);
  });

  it('a failed backup blocks the rewrite', async () => {
    let fired = false;
    const s = await start({ fsHooks: { copyFile: async () => { fired = true; throw errnoError('EACCES'); } } });
    const before = fs.readFileSync(s.csvPath);
    const res = await del(s.baseUrl, '1');
    assert.ok(fired);
    assert.equal(res.status, 500);
    assert.deepEqual(res.body, { error: 'Failed to delete movie' });
    assert.deepEqual(fs.readFileSync(s.csvPath), before);
    assert.equal((await request<MovieJson[]>(s.baseUrl, '/api/movies')).body.length, 5);
  });

  it('an import (an append) makes no backup', async () => {
    const s = await start({ tmdbApiKey: 'k', tmdb: stubTmdb() });
    assert.equal((await postJson(s.baseUrl, '/api/tmdb/import', { movieId: 603 })).status, 201);
    assert.deepEqual(backups(s.dir), []);
  });
});

describe('A multi-request operation pins the backup before its first request', () => {
  const isPinned = (n: string) => n.endsWith('.pinned.csv');
  const pinned = (dir: string) => backups(dir).filter(isPinned);
  const ordinary = (dir: string) => backups(dir).filter((n) => n.startsWith('movies.') && !isPinned(n));
  const assertOnePinned = (dir: string, before: Buffer) => {
    const pins = pinned(dir);
    assert.equal(pins.length, 1, 'one pinned copy for the whole operation');
    assert.match(pins[0], /^movies\.\d{8}-\d{6}-\d{3}\.op-[a-z]+\.pinned\.csv$/, 'named after its operation');
    assert.deepEqual(fs.readFileSync(path.join(dir, BACKUP_DIR, pins[0])), before);
  };

  // Back to back, with no pause: backup names must not collide within one millisecond either.
  // spec: catalogue-recovery | A long bulk operation keeps the file from before it
  it('eight refresh requests with one operation id keep the file from before the first', async () => {
    const s = await start({ tmdbApiKey: 'k', tmdb: stubTmdb() });
    const before = fs.readFileSync(s.csvPath);
    for (let i = 0; i < 8; i++) {
      const res = await postJson(s.baseUrl, '/api/movies/refresh', { ids: [String((i % 5) + 1)], operation: 'op-refresh' });
      assert.equal(res.status, 200);
    }
    assertOnePinned(s.dir, before);
    assert.equal(ordinary(s.dir).length, BACKUPS_KEPT, 'the ordinary rotation is unchanged');
  });

  it('bulk deletes with one operation id pin only the first backup; without an id nothing is pinned', async () => {
    const s = await start();
    const before = fs.readFileSync(s.csvPath);
    for (const id of ['1', '2']) {
      assert.equal((await postJson(s.baseUrl, '/api/movies/bulk-delete', { ids: [id], operation: 'op-delete' })).status, 200);
    }
    assert.equal((await postJson(s.baseUrl, '/api/movies/bulk-delete', { ids: ['3'] })).status, 200);
    assertOnePinned(s.dir, before);
    assert.equal(ordinary(s.dir).length, 2);
  });

  it('a restart mid-operation pins nothing new: the folder, not memory, records the pin', async () => {
    const dir = dirWith(FIXTURES.basic());
    const before = fs.readFileSync(path.join(dir, 'movies.csv'));
    const first = await start({ dir });
    assert.equal((await postJson(first.baseUrl, '/api/movies/bulk-delete', { ids: ['1'], operation: 'op-restart' })).status, 200);
    await first.close();
    const second = await start({ dir });
    assert.equal((await postJson(second.baseUrl, '/api/movies/bulk-delete', { ids: ['2'], operation: 'op-restart' })).status, 200);
    assertOnePinned(dir, before);
    assert.equal(ordinary(dir).length, 1);
  });

  // spec: catalogue-recovery | Only three pinned backups are kept
  it(`keeps the newest ${PINNED_BACKUPS_KEPT} pinned copies and leaves the ordinary ones alone`, async () => {
    const s = await start();
    for (let op = 1; op <= PINNED_BACKUPS_KEPT + 1; op++) {
      assert.equal((await postJson(s.baseUrl, '/api/movies/bulk-delete', { ids: [String(op)], operation: `op-${op}` })).status, 200);
    }
    const pins = pinned(s.dir);
    assert.equal(pins.length, PINNED_BACKUPS_KEPT);
    assert.equal(ordinary(s.dir).length, 0, 'each operation made one rewrite, its first, so pinned');
    // The first operation's copy (the file with all five rows) is the one that went.
    const rows = pins.map((n) => fs.readFileSync(path.join(s.dir, BACKUP_DIR, n), 'utf8').trim().split('\n').length - 1);
    assert.deepEqual(rows, [4, 3, 2]);
  });

  // spec: catalogue-recovery | Malformed operation id
  for (const route of ['/api/movies/bulk-delete', '/api/movies/refresh']) {
    for (const operation of ['has space', 'x'.repeat(65), '', 'a/b', 42]) {
      it(`${route} answers 400 to operation ${JSON.stringify(operation).slice(0, 20)} and writes nothing`, async () => {
        const s = await start({ tmdbApiKey: 'k', tmdb: stubTmdb() });
        const before = fs.readFileSync(s.csvPath);
        const res = await postJson<ApiError>(s.baseUrl, route, { ids: ['1'], operation });
        assert.equal(res.status, 400);
        assert.match(res.body.error, /operation/);
        assert.deepEqual(fs.readFileSync(s.csvPath), before);
        assert.deepEqual(backups(s.dir), []);
      });
    }
  }
});

describe('The catalogue file can be downloaded as stored', () => {
  it('serves the exact bytes (BOM, CRLF) as a dated attachment', async () => {
    const content = BOM + [HEADER, csvRow('1', 'One'), csvRow('2', 'Two')].join('\r\n') + '\r\n';
    const s = await start({ dir: dirWith(content) });
    const res = await fetch(s.baseUrl + '/api/catalogue/file');
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type') ?? '', /^text\/csv/);
    assert.match(res.headers.get('content-disposition') ?? '', /^attachment; filename="?movies-\d{4}-\d{2}-\d{2}\.csv"?$/);
    assert.deepEqual(Buffer.from(await res.arrayBuffer()), Buffer.from(content, 'utf8'));
  });

  it('404 with a JSON error when there is no file', async () => {
    const s = await start({ dir: dirWith(null) });
    const res = await request<ApiError>(s.baseUrl, '/api/catalogue/file');
    assert.equal(res.status, 404);
    assert.equal(res.headers.get('content-disposition'), null);
    assert.deepEqual(res.body, { error: 'No catalogue file yet' });
  });

  it('works while the file cannot be loaded', async () => {
    const content = 'Movie ID,Name,Name\n1,A,B\n';
    const s = await start({ dir: dirWith(content) });
    assert.equal((await request(s.baseUrl, '/api/movies')).status, 500);
    const res = await fetch(s.baseUrl + '/api/catalogue/file');
    assert.equal(res.status, 200);
    assert.equal(await res.text(), content);
  });
});

describe('A deleted movie can be restored', () => {
  it('Undo right after delete brings back the same values', async () => {
    const s = await start();
    const original = (await request<MovieJson>(s.baseUrl, '/api/movies/2')).body;
    assert.equal((await del(s.baseUrl, '2')).status, 200);
    const res = await restore(s.baseUrl, '2');
    assert.equal(res.status, 201);
    assert.deepEqual(res.body, original);
    assert.deepEqual((await request<MovieJson>(s.baseUrl, '/api/movies/2')).body, original);
    assert.match(fs.readFileSync(s.csvPath, 'utf8'), /\n2,/);
    // Restored once: the trash entry is gone.
    assert.equal((await restore(s.baseUrl, '2')).status, 404);
  });

  it('a restored movie keeps its Date Added', async () => {
    const s = await start({ tmdbApiKey: 'k', tmdb: stubTmdb(), now: () => new Date(2026, 11, 1, 9, 5) });
    fs.writeFileSync(s.csvPath, `${HEADER},Date Added\n`, 'utf8');
    assert.equal((await postJson(s.baseUrl, '/api/tmdb/import', { movieId: 603 })).status, 201);
    assert.equal((await del(s.baseUrl, '603')).status, 200);
    const res = await restore(s.baseUrl, '603');
    assert.equal(res.status, 201);
    assert.equal(res.body['Date Added'], '2026-12-01 09:05');
  });

  it('404 for an id that was never deleted, or after a restart', async () => {
    const s = await start();
    assert.equal((await restore(s.baseUrl, '1')).status, 404);
    assert.equal((await del(s.baseUrl, '1')).status, 200);
    const restarted = await start({ dir: s.dir });
    assert.equal((await restore(restarted.baseUrl, '1')).status, 404);
  });

  it('409 when the movie was added back before Undo, keeping one row', async () => {
    const s = await start();
    assert.equal((await del(s.baseUrl, '1')).status, 200);
    fs.appendFileSync(s.csvPath, csvRow('1', 'Back again') + '\n');
    const res = await restore(s.baseUrl, '1');
    assert.equal(res.status, 409);
    const list = (await request<MovieJson[]>(s.baseUrl, '/api/movies')).body;
    assert.equal(list.filter((m) => m['Movie ID'] === '1').length, 1);
  });

  it('500 and nothing remembered lost when the append fails', async () => {
    let failAppend = true;
    const s = await start({ fsHooks: { appendFile: async (p, data) => {
      if (failAppend) throw errnoError('EACCES');
      await fs.promises.appendFile(p, data, 'utf-8');
    } } });
    assert.equal((await del(s.baseUrl, '1')).status, 200);
    const res = await restore(s.baseUrl, '1');
    assert.equal(res.status, 500);
    assert.deepEqual(res.body, { error: 'Failed to restore movie' });
    failAppend = false;
    assert.equal((await restore(s.baseUrl, '1')).status, 201);
  });
});
