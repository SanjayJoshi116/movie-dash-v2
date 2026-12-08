// Coverage for openspec/specs/catalog-persistence/spec.md — one describe per requirement.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  serverPool, request, postJson, readCsvRows, deferred, stubTmdb, tmdbError, tmdbDetails,
  csvRow, errnoError, reached, HEADER, BOM, EXTENDED_VALUES, type TestServer,
} from './helpers';
import { NEW_FILE_COLUMNS } from '../catalogueStore';
import { TMDB_APPEND } from '../tmdbRow';

type MovieJson = Record<string, string>;

const start = serverPool();

const importOpts = (tmdb = stubTmdb()) => ({ tmdbApiKey: 'k', tmdb });
const ids = async (s: TestServer) => (await readCsvRows(s.csvPath)).map((r) => r['Movie ID']);

describe('Catalogue reads reflect the latest committed write', () => {
  it('refetch after import includes the movie; after delete omits it', async () => {
    const s = await start(importOpts());
    assert.equal((await postJson(s.baseUrl, '/api/tmdb/import', { movieId: 603 })).status, 201);
    let list = await request<MovieJson[]>(s.baseUrl, '/api/movies');
    assert.ok(list.body.some((m) => m['Movie ID'] === '603'));
    assert.equal((await request(s.baseUrl, '/api/movies/603', { method: 'DELETE' })).status, 200);
    list = await request<MovieJson[]>(s.baseUrl, '/api/movies');
    assert.ok(!list.body.some((m) => m['Movie ID'] === '603'));
  });

  it('requires revalidation: no-cache + ETag, 304 when unchanged, new ETag after a write', async () => {
    const s = await start();
    const first = await request(s.baseUrl, '/api/movies');
    assert.equal(first.headers.get('cache-control'), 'no-cache');
    const etag = first.headers.get('etag');
    assert.ok(etag);
    const notModified = await fetch(s.baseUrl + '/api/movies', { headers: { 'If-None-Match': etag } });
    assert.equal(notModified.status, 304);
    await request(s.baseUrl, '/api/movies/1', { method: 'DELETE' });
    const afterWrite = await fetch(s.baseUrl + '/api/movies', { headers: { 'If-None-Match': etag } });
    assert.equal(afterWrite.status, 200);
    assert.notEqual(afterWrite.headers.get('etag'), etag);
  });
});

describe('Mutations are serialized and atomic', () => {
  it('concurrent deletes both succeed and the file contains neither', async () => {
    const s = await start();
    const [a, b, c] = await Promise.all(['2', '3', '4'].map((id) => request(s.baseUrl, `/api/movies/${id}`, { method: 'DELETE' })));
    assert.deepEqual([a.status, b.status, c.status], [200, 200, 200]);
    assert.deepEqual(await ids(s), ['1', '5']);
    assert.deepEqual(fs.readdirSync(s.dir).filter((f) => f.endsWith('.tmp')), []);
  });

  it('import during delete: after restart the import is present and the delete absent', async () => {
    const s = await start(importOpts(stubTmdb({}, 20)));
    const [imp, del] = await Promise.all([
      postJson(s.baseUrl, '/api/tmdb/import', { movieId: 603 }),
      request(s.baseUrl, '/api/movies/2', { method: 'DELETE' }),
    ]);
    assert.equal(imp.status, 201);
    assert.equal(del.status, 200);
    const restarted = await start({ dir: s.dir });
    const list = await request<MovieJson[]>(restarted.baseUrl, '/api/movies');
    const listed = list.body.map((m) => m['Movie ID']);
    assert.ok(listed.includes('603'));
    assert.ok(!listed.includes('2'));
  });

  it('a failed write leaves the file and the served catalogue unchanged', async () => {
    // Faults injected through fsHooks (not chmod, which root ignores): the delete's rename and the
    // import's append both fail with EACCES, on every platform and as any user.
    const fail = async () => { throw errnoError('EACCES'); };
    const s = await start({ ...importOpts(), fsHooks: { rename: fail, appendFile: fail, sleep: async () => undefined } });
    const before = fs.readFileSync(s.csvPath, 'utf8');
    const listBefore = (await request<MovieJson[]>(s.baseUrl, '/api/movies')).body;
    const del = await request<{ error: string }>(s.baseUrl, '/api/movies/1', { method: 'DELETE' });
    assert.equal(del.status, 500);
    const imp = await postJson<{ error: string }>(s.baseUrl, '/api/tmdb/import', { movieId: 603 });
    assert.equal(imp.status, 500);
    assert.equal(imp.body.error, 'Failed to save movie');
    assert.equal(fs.readFileSync(s.csvPath, 'utf8'), before);
    assert.deepEqual((await request<MovieJson[]>(s.baseUrl, '/api/movies')).body, listBefore);
  });
});

describe('Duplicate imports are rejected', () => {
  it('double-click import of one id stores exactly one row; the other gets 409', async () => {
    const s = await start(importOpts(stubTmdb({}, 30)));
    const results = await Promise.all([
      postJson(s.baseUrl, '/api/tmdb/import', { movieId: 603 }),
      postJson(s.baseUrl, '/api/tmdb/import', { movieId: 603 }),
    ]);
    assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
    assert.equal((await ids(s)).filter((id) => id === '603').length, 1);
  });

  it('importing an id already in the catalogue is a 409 with no TMDB calls', async () => {
    const tmdb = stubTmdb();
    const s = await start(importOpts(tmdb));
    assert.equal((await postJson(s.baseUrl, '/api/tmdb/import', { movieId: 1 })).status, 409);
    assert.equal(tmdb.calls.length, 0);
  });

  it('a duplicate written externally while TMDB is being fetched is caught inside the queue', async () => {
    const gate = deferred();
    const atFetch = reached();
    const tmdb = stubTmdb({ '/movie/777': async () => { atFetch.hit(); await gate.promise; return tmdbDetails(777); } });
    const s = await start(importOpts(tmdb));
    const pending = postJson(s.baseUrl, '/api/tmdb/import', { movieId: 777 });
    await atFetch.promise; // past the route's pre-check: TMDB is being fetched
    fs.appendFileSync(s.csvPath, csvRow('777', 'Added Externally') + '\n');
    gate.resolve();
    assert.equal((await pending).status, 409);
    assert.ok(tmdb.calls.length > 0, 'the 409 came from the in-queue check, not the pre-check');
    assert.equal((await ids(s)).filter((id) => id === '777').length, 1);
  });
});

describe('External edits to the catalogue file are preserved', () => {
  it('row added by an external tool survives an in-app delete', async () => {
    const s = await start();
    fs.appendFileSync(s.csvPath, csvRow('99', 'External') + '\n');
    assert.equal((await request(s.baseUrl, '/api/movies/1', { method: 'DELETE' })).status, 200);
    assert.ok((await ids(s)).includes('99'));
  });

  it('column added by an external tool: an in-app import aligns to the new header', async () => {
    const s = await start(importOpts());
    const content = fs.readFileSync(s.csvPath, 'utf8').trimEnd().split('\n');
    fs.writeFileSync(s.csvPath, [content[0] + ',Extra Col', ...content.slice(1).map((l) => l + ',x')].join('\n') + '\n');
    assert.equal((await postJson(s.baseUrl, '/api/tmdb/import', { movieId: 603 })).status, 201);
    const rows = await readCsvRows(s.csvPath);
    const imported = rows.find((r) => r['Movie ID'] === '603');
    assert.ok(imported);
    assert.equal(imported['Name'], 'Movie 603');
    assert.equal(imported['Release Date'], '2021-05-01');
    assert.equal(imported['Extra Col'], '');
    assert.ok(rows.filter((r) => r['Movie ID'] !== '603').every((r) => r['Extra Col'] === 'x'));
  });
});

describe('Mutations wait for the catalogue to load', () => {
  it('import before the initial load completes gets 503 and writes nothing', async () => {
    const gate = deferred();
    const s = await start({ ...importOpts(), onBeforeLoad: () => gate.promise, waitForReady: false });
    const before = fs.readFileSync(s.csvPath, 'utf8');
    assert.equal((await postJson(s.baseUrl, '/api/tmdb/import', { movieId: 603 })).status, 503);
    assert.equal((await request(s.baseUrl, '/api/movies/1', { method: 'DELETE' })).status, 503);
    assert.equal(fs.readFileSync(s.csvPath, 'utf8'), before);
    gate.resolve();
    await s.ready;
  });

  it('refuses to append to a non-empty file whose header could not be read', async () => {
    const s = await start(importOpts());
    // Non-empty but no header line (e.g. a file left with only blank lines): the import must not
    // guess a column order and append into it.
    fs.writeFileSync(s.csvPath, '\n\n');
    const res = await postJson(s.baseUrl, '/api/tmdb/import', { movieId: 603 });
    assert.equal(res.status, 500);
    assert.equal(fs.readFileSync(s.csvPath, 'utf8'), '\n\n');
  });
});

describe('Common hand-edited file shapes are tolerated', () => {
  it('BOM-prefixed file: ids resolve for get and delete', async () => {
    const s = await start({ fixture: 'bom' });
    const list = await request<MovieJson[]>(s.baseUrl, '/api/movies');
    assert.deepEqual(list.body.map((m) => m['Movie ID']), ['1', '2']);
    assert.equal((await request(s.baseUrl, '/api/movies/2')).status, 200);
    assert.equal((await request(s.baseUrl, '/api/movies/2', { method: 'DELETE' })).status, 200);
    // The rewrite keeps the file's BOM (exactly one), so Excel still reads it as UTF-8.
    const text = fs.readFileSync(s.csvPath, 'utf8');
    assert.ok(text.startsWith(BOM));
    assert.ok(!text.startsWith(BOM + BOM));
  });

  it('CRLF file: import and delete keep every line ending CRLF', async () => {
    const s = await start(importOpts());
    fs.writeFileSync(s.csvPath, [HEADER, csvRow('1', 'One'), csvRow('2', 'Two')].join('\r\n') + '\r\n', 'utf8');
    assert.equal((await postJson(s.baseUrl, '/api/tmdb/import', { movieId: 603 })).status, 201);
    let text = fs.readFileSync(s.csvPath, 'utf8');
    assert.equal(text.split('\r\n').length - 1, text.split('\n').length - 1, 'append wrote CRLF');
    assert.equal((await request(s.baseUrl, '/api/movies/1', { method: 'DELETE' })).status, 200);
    text = fs.readFileSync(s.csvPath, 'utf8');
    assert.ok(text.endsWith('\r\n'));
    assert.equal(text.split('\r\n').length - 1, text.split('\n').length - 1, 'rewrite wrote CRLF');
    assert.deepEqual(await ids(s), ['2', '603']);
  });

  it('a file the app creates has no BOM, LF endings, and the full NEW_FILE_COLUMNS header', async () => {
    const s = await start({ fixture: 'empty', ...importOpts(), now: () => new Date(2026, 11, 1, 19, 28, 59) });
    assert.equal((await postJson(s.baseUrl, '/api/tmdb/import', { movieId: 603 })).status, 201);
    const text = fs.readFileSync(s.csvPath, 'utf8');
    assert.ok(!text.startsWith(BOM));
    assert.ok(!text.includes('\r'));
    assert.equal(text.split('\n')[0], NEW_FILE_COLUMNS.join(','));
    const stored = (await readCsvRows(s.csvPath))[0];
    assert.equal(stored['Keywords/Tags'], 'heist, new york');
    // Every extended column is filled from the one response, and Date Added is the import time (local).
    for (const [column, value] of Object.entries(EXTENDED_VALUES)) assert.equal(stored[column], value, column);
    assert.equal(stored['Original Title'], 'Original 603');
    assert.equal(stored['Date Added'], '2026-12-01 19:28');
  });

  it('no trailing newline: the previous last row is intact and the import is its own row', async () => {
    const s = await start({ fixture: 'noTrailingNewline', ...importOpts() });
    assert.equal((await postJson(s.baseUrl, '/api/tmdb/import', { movieId: 603 })).status, 201);
    const rows = await readCsvRows(s.csvPath);
    assert.deepEqual(rows.map((r) => r['Movie ID']), ['1', '2', '603']);
    assert.equal(rows[1]['Release Date'], '2020-01-01');
  });

  it('empty file: an import writes the header first', async () => {
    const s = await start({ fixture: 'empty', ...importOpts() });
    assert.equal((await postJson(s.baseUrl, '/api/tmdb/import', { movieId: 603 })).status, 201);
    const rows = await readCsvRows(s.csvPath);
    assert.equal(rows.length, 1);
    assert.equal(rows[0]['Movie ID'], '603');
  });
});

describe('Stored values round-trip faithfully and safely', () => {
  it('escaped values are served unescaped and are not double-escaped by a rewrite', async () => {
    const s = await start({ fixture: 'formulaValues' });
    const names = (await request<MovieJson[]>(s.baseUrl, '/api/movies')).body.map((m) => m.Name);
    assert.deepEqual(names, ['+1', '-Ism', 'Plain']);
    assert.equal((await request(s.baseUrl, '/api/movies/3', { method: 'DELETE' })).status, 200);
    const stored = (await readCsvRows(s.csvPath)).map((r) => r.Name);
    assert.deepEqual(stored, ["'+1", "'-Ism"]);
  });

  it('a movie with no credited director is stored with an empty Director, not a placeholder', async () => {
    const s = await start(importOpts(stubTmdb({ '/movie/42': tmdbDetails(42, { credits: { cast: [{ name: 'Solo Actor' }], crew: [] } }) })));
    assert.equal((await postJson(s.baseUrl, '/api/tmdb/import', { movieId: 42 })).status, 201);
    const stored = (await readCsvRows(s.csvPath)).find((r) => r['Movie ID'] === '42');
    assert.equal(stored?.Director, '');
    assert.equal(stored?.['Actors/Actresses'], 'Solo Actor');
    assert.equal(stored?.Genres, 'Action, Drama');
  });

  it('a comma inside a name is replaced, so the joined list splits into the real names (B147)', async () => {
    const tmdb = stubTmdb({
      '/movie/42': tmdbDetails(42, {
        production_companies: [{ name: 'Example Films, Inc.' }, { name: ' ' }, { name: 'Studio B' }],
      }),
    });
    const s = await start(importOpts(tmdb));
    assert.equal((await postJson(s.baseUrl, '/api/tmdb/import', { movieId: 42 })).status, 201);
    const stored = (await readCsvRows(s.csvPath)).find((r) => r['Movie ID'] === '42');
    assert.equal(stored?.['Production Company'], 'Example Films Inc., Studio B');
    assert.equal(stored?.['Production Country'], 'United Kingdom, United States of America');
  });

  it('an imported formula-like title is stored escaped and served as entered', async () => {
    const s = await start(importOpts(stubTmdb({ '/movie/42': tmdbDetails(42, { title: '=HYPERLINK("x")' }) })));
    assert.equal((await postJson(s.baseUrl, '/api/tmdb/import', { movieId: 42 })).status, 201);
    const stored = (await readCsvRows(s.csvPath)).find((r) => r['Movie ID'] === '42');
    assert.equal(stored?.Name, `'=HYPERLINK("x")`);
    const served = (await request<MovieJson>(s.baseUrl, '/api/movies/42')).body;
    assert.equal(served.Name, '=HYPERLINK("x")');
  });

  it('a title that starts with an apostrophe before a formula character keeps its apostrophe', async () => {
    const s = await start(importOpts(stubTmdb({ '/movie/42': tmdbDetails(42, { title: "'-ism" }) })));
    assert.equal((await postJson(s.baseUrl, '/api/tmdb/import', { movieId: 42 })).status, 201);
    assert.equal((await readCsvRows(s.csvPath)).find((r) => r['Movie ID'] === '42')?.Name, "''-ism");
    // Survives a real load (a second server on the same file) and a rewrite (deleting another movie).
    const again = await start({ dir: s.dir });
    assert.equal((await request<MovieJson>(again.baseUrl, '/api/movies/42')).body.Name, "'-ism");
    assert.equal((await request(again.baseUrl, '/api/movies/1', { method: 'DELETE' })).status, 200);
    assert.equal((await request<MovieJson>(again.baseUrl, '/api/movies/42')).body.Name, "'-ism");
    assert.equal((await readCsvRows(s.csvPath)).find((r) => r['Movie ID'] === '42')?.Name, "''-ism");
  });

  it('a title that starts with a tab before a formula is stored escaped once and served as entered (B181)', async () => {
    const title = '\t=HYPERLINK("x")';
    const s = await start(importOpts(stubTmdb({ '/movie/42': tmdbDetails(42, { title }) })));
    assert.equal((await postJson(s.baseUrl, '/api/tmdb/import', { movieId: 42 })).status, 201);
    assert.equal((await readCsvRows(s.csvPath)).find((r) => r['Movie ID'] === '42')?.Name, `'${title}`);
    // A real load and a rewrite (deleting another movie) neither drop nor double the guard.
    const again = await start({ dir: s.dir });
    assert.equal((await request(again.baseUrl, '/api/movies/1', { method: 'DELETE' })).status, 200);
    assert.equal((await request<MovieJson>(again.baseUrl, '/api/movies/42')).body.Name, title);
    assert.equal((await readCsvRows(s.csvPath)).find((r) => r['Movie ID'] === '42')?.Name, `'${title}`);
  });
});

describe('Errors are reported accurately', () => {
  it('unknown TMDB id → 404', async () => {
    const s = await start(importOpts(stubTmdb({ '/movie/999': tmdbError(404) })));
    const res = await postJson<{ error: string }>(s.baseUrl, '/api/tmdb/import', { movieId: 999 });
    assert.equal(res.status, 404);
    assert.equal(res.body.error, 'Movie not found on TMDB');
  });

  it('other TMDB failure → 502', async () => {
    const s = await start(importOpts(stubTmdb({ '/movie/5000': tmdbError(500) })));
    assert.equal((await postJson(s.baseUrl, '/api/tmdb/import', { movieId: 5000 })).status, 502);
  });

  it('oversized body → 413, malformed JSON → 400', async () => {
    const s = await start(importOpts());
    const big = await postJson(s.baseUrl, '/api/tmdb/import', { pad: 'a'.repeat(20000) });
    assert.equal(big.status, 413);
    const bad = await request(s.baseUrl, '/api/tmdb/import', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{bad' });
    assert.equal(bad.status, 400);
  });

  it('invalid movieId → 400', async () => {
    const s = await start(importOpts());
    assert.equal((await postJson(s.baseUrl, '/api/tmdb/import', { movieId: 'abc' })).status, 400);
  });
});

describe('Ambiguous file headers never cause data loss (blank header cells)', () => {
  it('a header ending in blank cells loads, lists, imports and deletes', async () => {
    const s = await start(importOpts());
    fs.writeFileSync(s.csvPath, [HEADER + ',,', csvRow('1', 'One') + ',,', csvRow('2', 'Two') + ',,'].join('\n') + '\n', 'utf8');
    const list = await request<MovieJson[]>(s.baseUrl, '/api/movies');
    assert.equal(list.status, 200);
    assert.deepEqual(list.body.map((m) => m['Movie ID']), ['1', '2']);
    assert.equal((await postJson(s.baseUrl, '/api/tmdb/import', { movieId: 603 })).status, 201);
    assert.equal((await request(s.baseUrl, '/api/movies/1', { method: 'DELETE' })).status, 200);
    assert.deepEqual(await ids(s), ['2', '603']);
    // The rewrite keeps only the named columns.
    assert.equal(fs.readFileSync(s.csvPath, 'utf8').split('\n')[0], HEADER);
  });

  it('a blank header cell in the middle keeps an imported row under its own columns', async () => {
    const s = await start(importOpts());
    const blankAfterId = (line: string) => line.replace(',', ',,');
    fs.writeFileSync(s.csvPath, [blankAfterId(HEADER), blankAfterId(csvRow('1', 'One'))].join('\n') + '\n', 'utf8');
    const res = await postJson<MovieJson>(s.baseUrl, '/api/tmdb/import', { movieId: 603 });
    assert.equal(res.status, 201);
    // The appended line has an empty cell in the blank column, so a fresh load reads it back intact.
    assert.match(fs.readFileSync(s.csvPath, 'utf8').trimEnd().split('\n').at(-1)!, /^603,,/);
    const restarted = await start({ dir: s.dir });
    const reloaded = (await request<MovieJson[]>(restarted.baseUrl, '/api/movies')).body.find((m) => m['Movie ID'] === '603');
    assert.deepEqual(reloaded, res.body);
  });
});

describe('Duplicate imports are rejected (against the current file)', () => {
  it('a row another tool removed can be re-imported straight away', async () => {
    const s = await start(importOpts());
    const rows = fs.readFileSync(s.csvPath, 'utf8').split('\n');
    fs.writeFileSync(s.csvPath, rows.filter((line) => !line.startsWith('1,')).join('\n'), 'utf8');
    const res = await postJson(s.baseUrl, '/api/tmdb/import', { movieId: 1 });
    assert.equal(res.status, 201);
    assert.equal((await ids(s)).filter((id) => id === '1').length, 1);
  });
});

describe('Imported rows are served as stored', () => {
  it('a field with no column in the file is not served, and extra file columns are present and empty', async () => {
    const header = HEADER.replace(',Poster URL', '');
    const row = (id: string, name: string) => csvRow(id, name).replace(',,,2020-01-01', ',,2020-01-01');
    const s = await start(importOpts());
    fs.writeFileSync(s.csvPath, [header, row('1', 'One')].join('\n') + '\n', 'utf8');

    const res = await postJson<MovieJson>(s.baseUrl, '/api/tmdb/import', { movieId: 603 });
    assert.equal(res.status, 201);
    assert.ok(!('Poster URL' in res.body));
    assert.equal(res.body['Keywords/Tags'], 'heist, new york');
    const served = (await request<MovieJson[]>(s.baseUrl, '/api/movies')).body.find((m) => m['Movie ID'] === '603');
    assert.deepEqual(served, res.body);

    const restarted = await start({ dir: s.dir });
    const reloaded = (await request<MovieJson[]>(restarted.baseUrl, '/api/movies')).body.find((m) => m['Movie ID'] === '603');
    assert.deepEqual(reloaded, res.body);
  });
});

describe('Imports store keywords only when the file has the column', () => {
  it('one TMDB request per import, with credits and keywords appended', async () => {
    const tmdb = stubTmdb();
    const s = await start(importOpts(tmdb));
    assert.equal((await postJson(s.baseUrl, '/api/tmdb/import', { movieId: 603 })).status, 201);
    assert.deepEqual(tmdb.calls, [{ path: '/movie/603', params: { append_to_response: TMDB_APPEND } }]);
    assert.equal(TMDB_APPEND, 'credits,keywords,videos,release_dates,watch/providers');
  });

  it('a file without the extended columns keeps its header and stores none of them', async () => {
    const s = await start(importOpts());
    fs.writeFileSync(s.csvPath, [HEADER, csvRow('1', 'One')].join('\n') + '\n', 'utf8');
    const res = await postJson<MovieJson>(s.baseUrl, '/api/tmdb/import', { movieId: 603 });
    assert.equal(res.status, 201);
    assert.equal(fs.readFileSync(s.csvPath, 'utf8').split('\n')[0], HEADER);
    for (const column of [...Object.keys(EXTENDED_VALUES), 'Original Title', 'Date Added']) {
      assert.ok(!(column in res.body), column);
    }
  });

  it('fills Keywords/Tags when the header has the column', async () => {
    const s = await start(importOpts());
    assert.equal((await postJson(s.baseUrl, '/api/tmdb/import', { movieId: 603 })).status, 201);
    const stored = (await readCsvRows(s.csvPath)).find((r) => r['Movie ID'] === '603');
    assert.equal(stored?.['Keywords/Tags'], 'heist, new york');
  });

  it('a header without Keywords/Tags is left unchanged and stores no keywords', async () => {
    const header = HEADER.replace(',Keywords/Tags', '');
    const s = await start(importOpts());
    fs.writeFileSync(s.csvPath, header + '\n', 'utf8');
    const res = await postJson<MovieJson>(s.baseUrl, '/api/tmdb/import', { movieId: 603 });
    assert.equal(res.status, 201);
    assert.ok(!('Keywords/Tags' in res.body));
    const lines = fs.readFileSync(s.csvPath, 'utf8').split('\n');
    assert.equal(lines[0], header);
    assert.doesNotMatch(lines[1], /heist/);
  });

  for (const [label, keywords] of [['missing', undefined], ['null', null], ['malformed', { keywords: 'heist' }]] as const) {
    it(`a ${label} keywords part imports with an empty Keywords/Tags`, async () => {
      const s = await start(importOpts(stubTmdb({ '/movie/42': tmdbDetails(42, { keywords }) })));
      const res = await postJson<MovieJson>(s.baseUrl, '/api/tmdb/import', { movieId: 42 });
      assert.equal(res.status, 201);
      assert.equal(res.body['Keywords/Tags'], '');
      assert.equal(res.body.Director, 'Some Director');
    });
  }

  it('malformed credits still import, with no director or cast', async () => {
    const s = await start(importOpts(stubTmdb({ '/movie/42': tmdbDetails(42, { credits: { crew: 'x', cast: 7 } }) })));
    const res = await postJson<MovieJson>(s.baseUrl, '/api/tmdb/import', { movieId: 42 });
    assert.equal(res.status, 201);
    assert.equal(res.body.Director, '');
    assert.equal(res.body['Actors/Actresses'], '');
    assert.equal(res.body['Keywords/Tags'], 'heist, new york');
  });

  it('whole-number popularity and vote average keep their ".0", as the stored catalogue has them', async () => {
    const s = await start(importOpts(stubTmdb({ '/movie/42': tmdbDetails(42, { vote_average: 7, popularity: 0 }) })));
    const res = await postJson<MovieJson>(s.baseUrl, '/api/tmdb/import', { movieId: 42 });
    assert.equal(res.status, 201);
    assert.equal(res.body['Vote Average'], '7.0');
    assert.equal(res.body['Popularity Score'], '0.0');
    assert.equal(res.body['Vote Count'], '100');
  });
});
