// Round-trip properties of the catalogue file (catalogue-roundtrip-properties), checked on seeded
// generated values through the store's real read/write path (no HTTP: JSON can't change a string).
// A failure names its seed; `MOVIE_DASH_SEED=<n> npx tsx --test server/__tests__/roundtrip.test.ts`
// replays it. Paste a found case into a fixed regression test next to the fix.
import { describe, it, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { cleanName, joinNames, NEW_FILE_COLUMNS, type CatalogueStore } from '../catalogueStore';
import { escapeCsvField, unsanitizeCsvValue } from '../../src/utils/csvEscape';
import type { Movie } from '../../src/types/movie';
import { BOM, csvFile, openStore, readCsvRows } from './helpers';
import { caseLabel, genFile, genRow, genValue, int, mulberry32, seedLabel, seeds } from './generate';

type Rec = Record<string, string>;

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'movie-dash-roundtrip-'));
after(() => fs.rmSync(root, { recursive: true, force: true }));

let caseNo = 0;
/** A fresh catalogue path in its own folder (rewrites put `.backups/` beside it). The file isn't created. */
function casePath(): string {
  const dir = path.join(root, String(caseNo++));
  fs.mkdirSync(dir);
  return path.join(dir, 'movies.csv');
}

const asRecords = (rows: readonly Movie[]): Rec[] => rows.map((m) => ({ ...m }) as unknown as Rec);
const asMovies = (rows: readonly Rec[]): Movie[] => rows.map((r) => ({ ...r }) as unknown as Movie);

async function load(csvPath: string): Promise<Rec[]> {
  return asRecords((await openStore(csvPath)).list());
}

/**
 * What a written value reads back as: the loader's documented normalisations (`catalog-data-format`)
 * and nothing else — a legacy exact `N/A` is empty, `Language` is trimmed and lower-cased (B146).
 * The import's comma → space rule for names is `joinNames`', not the store's (tested below).
 * A new rule goes into the spec and CLAUDE.md first, then here — never just to make a case pass.
 */
function expectedAfterLoad(column: string, value: string): string {
  if (value === 'N/A') return '';
  return column === 'Language' ? value.trim().toLowerCase() : value;
}

/** A row as the app holds it after a load. */
const normalized = (rec: Rec): Rec => Object.fromEntries(Object.entries(rec).map(([k, v]) => [k, expectedAfterLoad(k, v)]));

function assertRows(seed: number, actual: Rec[], written: Rec[], columns: readonly string[], what: string): void {
  assert.equal(actual.length, written.length, `${what}: row count, ${seedLabel(seed)}`);
  written.forEach((rec, i) => {
    assert.deepEqual(Object.keys(actual[i]), columns, `${what}, row ${i}: columns, ${seedLabel(seed)}`);
    for (const col of columns) {
      const value = rec[col] ?? '';
      assert.equal(actual[i][col], expectedAfterLoad(col, value), `${what}, row ${i}: ${caseLabel(seed, col, value)}`);
    }
  });
}

/** One queued reload → rewrite of what was read: the file's bytes afterwards. */
async function rewriteFromDisk(store: CatalogueStore, csvPath: string): Promise<Buffer> {
  await store.enqueue(async (tx) => {
    await tx.reload();
    await tx.rewrite([...store.list()]);
  });
  return fs.readFileSync(csvPath);
}

// Formula characters, listed independently of csvEscape.ts so the check isn't the code under test.
const FORMULA_START = /^[=+\-@\t\r]/;

describe('catalogue file round trip (generated values)', () => {
  it('a row appended through the store loads back as written (property 1)', async () => {
    for (const seed of seeds()) {
      const rand = mulberry32(seed);
      const csvPath = casePath();
      let header: readonly string[] = NEW_FILE_COLUMNS;
      let records: Rec[] = [];
      // Mostly an existing generated file; sometimes none, so the append creates it.
      if (rand() >= 0.1) {
        const file = genFile(rand);
        fs.writeFileSync(csvPath, csvFile(file.spec), 'utf8');
        header = file.spec.header;
        records = file.records;
      }
      const columns = header.filter((h) => h !== '');
      const added = genRow(rand, columns);
      const store = await openStore(csvPath);
      await store.enqueue(async (tx) => {
        await tx.reloadIfChanged();
        await tx.append(asMovies([added])[0]);
      });
      assertRows(seed, await load(csvPath), [...records, added], columns, 'after append');
    }
  });

  it('load → rewrite → load is a fixed point that keeps the BOM and line endings (property 2)', async () => {
    for (const seed of seeds()) {
      const rand = mulberry32(seed);
      const label = seedLabel(seed);

      // A generated file, which may quote differently from the app (every cell, a blank header cell).
      const { spec, records } = genFile(rand);
      const text = csvFile(spec);
      const csvPath = casePath();
      fs.writeFileSync(csvPath, text, 'utf8');
      const columns = spec.header.filter((h) => h !== '');
      const store = await openStore(csvPath);
      const first = asRecords(store.list());
      assertRows(seed, first, records, columns, 'generated file');

      const once = await rewriteFromDisk(store, csvPath);
      const onceText = once.toString('utf8');
      // The line ending is read from the header line's end; a file with no line break at all gets LF.
      const eol = text.includes('\n') ? spec.eol : '\n';
      assert.equal(onceText.startsWith(BOM), spec.bom, `BOM kept, ${label}`);
      assert.ok(onceText.slice(spec.bom ? 1 : 0).startsWith(columns.map(escapeCsvField).join(',') + eol), `header and line ending kept, ${label}`);
      assert.ok(onceText.endsWith(eol), `trailing line ending, ${label}`);
      assert.deepEqual(await load(csvPath), first, `rows after a rewrite, ${label}`);

      const twice = await rewriteFromDisk(store, csvPath);
      assert.ok(twice.equals(once), `a second rewrite changed the file, ${label}`);

      // A file the app wrote, from rows as it holds them (loaded, so normalised): rewriting it is byte-identical.
      const appPath = casePath();
      fs.writeFileSync(appPath, csvFile({ header: columns, bom: spec.bom, eol: spec.eol }), 'utf8');
      const appRows = Array.from({ length: int(rand, 1, 4) }, () => normalized(genRow(rand, columns)));
      const appStore = await openStore(appPath);
      await appStore.enqueue((tx) => tx.rewrite(asMovies(appRows)));
      const written = fs.readFileSync(appPath);
      assert.ok((await rewriteFromDisk(appStore, appPath)).equals(written), `an app-written file changed on rewrite, ${label}`);
      assertRows(seed, await load(appPath), appRows, columns, 'app-written file');
    }
  });

  it('a stored cell starting with a formula character is escaped exactly once (property 3)', async () => {
    const columns = [...NEW_FILE_COLUMNS];
    for (const seed of seeds()) {
      const rand = mulberry32(seed);
      const csvPath = casePath();
      fs.writeFileSync(csvPath, csvFile({ header: columns }), 'utf8');
      const rows = Array.from({ length: int(rand, 1, 4) }, () => genRow(rand, columns));
      const store = await openStore(csvPath);
      // Both writers: the rewrite and the append.
      await store.enqueue(async (tx) => {
        await tx.rewrite(asMovies(rows.slice(0, -1)));
        await tx.append(asMovies(rows.slice(-1))[0]);
      });
      const stored = await readCsvRows(csvPath);
      assert.equal(stored.length, rows.length, `row count, ${seedLabel(seed)}`);
      rows.forEach((rec, i) => {
        for (const col of columns) {
          const value = rec[col];
          const cell = stored[i][col];
          const label = `row ${i}: ${caseLabel(seed, col, value)}, stored ${JSON.stringify(cell)}`;
          if (FORMULA_START.test(value.replace(/^'+/, ''))) {
            assert.equal(cell, `'${value}`, `one guard apostrophe, ${label}`);
          } else {
            assert.equal(cell, value, `stored unchanged, ${label}`);
          }
          assert.equal(unsanitizeCsvValue(cell), value, `unescapes to the value, ${label}`);
        }
      });
    }
  });

  it('joinNames: splitting the cell gives the cleaned names, in order', () => {
    for (const seed of seeds()) {
      const rand = mulberry32(seed);
      for (let n = 0; n < 4; n++) {
        const names = Array.from({ length: int(rand, 0, 6) }, () => genValue(rand));
        const cell = joinNames(names.map((name) => ({ name })));
        const expected = names.map(cleanName).filter((name) => name !== '');
        assert.deepEqual(cell === '' ? [] : cell.split(', '), expected, `${seedLabel(seed)}, names ${JSON.stringify(names)}`);
      }
    }
  });
});
