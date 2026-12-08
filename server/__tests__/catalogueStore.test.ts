// The catalogue store on its own, without Express: load, append, rewrite, the id index and the op
// queue. Route-level behaviour stays covered through createApp() in the other files.
import { describe, it, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createCatalogueStore, CatalogueChangedError, type CatalogueStore, type CatalogueStoreOptions } from '../catalogueStore';
import { csvRow, deferred, isPending, HEADER } from './helpers';
import type { Movie } from '../../src/types/movie';

const dirs: string[] = [];
after(() => { for (const d of dirs) fs.rmSync(d, { recursive: true, force: true }); });

function tempCsv(content: string | null): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'movie-dash-store-'));
  dirs.push(dir);
  const csvPath = path.join(dir, 'movies.csv');
  if (content !== null) fs.writeFileSync(csvPath, content, 'utf8');
  return csvPath;
}

async function openStore(content: string | null, opts: Partial<CatalogueStoreOptions> = {}): Promise<{ store: CatalogueStore; csvPath: string }> {
  const csvPath = tempCsv(content);
  const store = createCatalogueStore({ csvPath, logger: { log: () => undefined, error: () => undefined }, ...opts });
  await store.ready;
  return { store, csvPath };
}

const twoRows = () => [HEADER, csvRow('1', 'One'), csvRow('2', 'Two')].join('\n') + '\n';
const row = (id: string, name: string) => ({ 'Movie ID': id, Name: name }) as unknown as Movie;

describe('catalogue store', () => {
  it('loads rows and indexes them by id', async () => {
    const { store } = await openStore(twoRows());
    assert.deepEqual(store.status(), { ready: true, loadError: null, count: 2 });
    assert.equal(store.get('2')?.Name, 'Two');
    assert.equal(store.has('3'), false);
  });

  it('loads a missing file as an empty catalogue', async () => {
    const { store } = await openStore(null);
    assert.deepEqual(store.status(), { ready: true, loadError: null, count: 0 });
  });

  it('keeps the first row when an id repeats', async () => {
    const { store } = await openStore([HEADER, csvRow('1', 'First'), csvRow('1', 'Second')].join('\n') + '\n');
    assert.equal(store.list().length, 2);
    assert.equal(store.get('1')?.Name, 'First');
  });

  it('records a load error for a duplicate header', async () => {
    const { store } = await openStore('Movie ID,Name,Name\n1,A,B\n');
    assert.equal(store.status().loadError?.name, 'DuplicateHeaderError');
  });

  it('append writes the row, updates memory and the index, and bumps the ETag', async () => {
    const { store, csvPath } = await openStore(twoRows());
    const before = store.etag();
    const stored = await store.enqueue(async (tx) => {
      await tx.reloadIfChanged();
      return tx.append(row('3', 'Three'));
    });
    assert.equal(stored.Name, 'Three');
    assert.equal(stored.Language, '', 'stored row carries every header column');
    assert.equal(store.get('3'), stored);
    assert.notEqual(store.etag(), before);
    assert.match(fs.readFileSync(csvPath, 'utf8'), /\n3,Three,/);
  });

  it('rewrite replaces file and memory, and rebuilds the index', async () => {
    const { store, csvPath } = await openStore(twoRows());
    await store.enqueue((tx) => tx.rewrite(store.list().filter((m) => m['Movie ID'] !== '1')));
    assert.equal(store.has('1'), false);
    assert.equal(store.get('2')?.Name, 'Two');
    assert.doesNotMatch(fs.readFileSync(csvPath, 'utf8'), /\n1,One,/);
  });

  it('rewrite throws CatalogueChangedError and changes nothing when another writer got there first', async () => {
    const { store, csvPath } = await openStore(twoRows());
    fs.appendFileSync(csvPath, csvRow('9', 'External') + '\n');
    await assert.rejects(store.enqueue((tx) => tx.rewrite([])), CatalogueChangedError);
    assert.equal(store.list().length, 2);
    assert.match(fs.readFileSync(csvPath, 'utf8'), /\n9,External,/);
  });

  it('reloadIfChanged picks up an external edit and reindexes', async () => {
    const { store, csvPath } = await openStore(twoRows());
    fs.appendFileSync(csvPath, csvRow('9', 'External') + '\n');
    await store.enqueue((tx) => tx.reloadIfChanged());
    assert.equal(store.get('9')?.Name, 'External');
  });

  it('runs queued ops one at a time, and a failed op does not break the queue', async () => {
    const { store } = await openStore(twoRows());
    const gate = deferred();
    const order: string[] = [];
    const first = store.enqueue(async () => { await gate.promise; order.push('first'); throw new Error('boom'); });
    const second = store.enqueue(async () => { order.push('second'); });
    assert.equal(await isPending(second), true, 'second waits for first');
    gate.resolve();
    await assert.rejects(first, /boom/);
    await second;
    assert.deepEqual(order, ['first', 'second']);
    await store.drain();
  });

  // catalog-persistence "The catalogue file's location is configurable": everything derives from csvPath.
  it('a catalogue under any file name keeps its backups and temp files beside it', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'movie-dash-store-'));
    dirs.push(dir);
    const csvPath = path.join(dir, 'my films.csv');
    fs.writeFileSync(csvPath, twoRows(), 'utf8');
    const store = createCatalogueStore({ csvPath, logger: { log: () => undefined, error: () => undefined } });
    await store.ready;
    assert.equal(store.filePath, csvPath);
    await store.enqueue((tx) => tx.rewrite([row('2', 'Two')]));
    assert.deepEqual(fs.readdirSync(dir).sort(), ['.backups', 'my films.csv']);
    const [backup] = fs.readdirSync(path.join(dir, '.backups'));
    assert.match(backup, /^my films\.\d{8}-\d{6}-\d{3}\.csv$/);
    assert.equal(fs.readFileSync(path.join(dir, '.backups', backup), 'utf8'), twoRows());
    await store.drain();
  });
});
