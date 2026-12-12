// Shared test harness for the Express server. Every test runs createApp() against a CSV in its
// own temp directory — never src/movies.csv. Fixtures are built in code (not checked-in .csv
// files, not the starter template) so each test controls its file's exact bytes (BOM, line
// endings, trailing newline) and editing the template can't move a server test.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import { after } from 'node:test';
import csv from 'csv-parser';
import { createApp, type CreateAppOptions } from '../app';
import { createCatalogueStore, NEW_FILE_COLUMNS, RENAME_RETRY_CODES, type CatalogueStore, type FsHooks } from '../catalogueStore';
import { listen } from '../bootstrap';
import { TmdbRequestError, type TmdbClient } from '../tmdb';
import { escapeCsvField, sanitizeCsvValue } from '../../src/utils/csvEscape';

export const HEADER = 'Movie ID,Name,Language,Runtime,Release Year,Genres,Director,Actors/Actresses,Production Company,Production Country,Box Office Revenue,Budget,Popularity Score,Vote Average,Vote Count,Poster URL,Keywords/Tags,Release Date';

export function csvRow(id: string, name: string): string {
  return `${id},${name},en,100,2020,Drama,Dir,"A, B",Co,United States of America,0,0,1,7,10,,,2020-01-01`;
}

const TEMPLATE_PATH = path.join(__dirname, '..', '..', 'public', 'movies.template.csv');

// Built from its code point, not an escape (see CLAUDE.md "Known gotchas").
export const BOM = String.fromCharCode(0xfeff);

/** The default fixture's rows (ids 1–5), keyed by column, so a change to NEW_FILE_COLUMNS can't shift a value. */
const BASIC_ROWS: Record<string, string>[] = [
  { 'Movie ID': '1', Name: 'Example Action Film', Language: 'en', Runtime: '124', 'Release Year': '2022', Genres: 'Action, Adventure, Thriller', Director: 'Jane Smith', 'Actors/Actresses': 'Actor One, Actor Two, Actor Three', 'Production Company': 'Example Studios', 'Production Country': 'United Kingdom, United States of America', 'Box Office Revenue': '850000000', Budget: '180000000', 'Popularity Score': '72.4', 'Vote Average': '7.8', 'Vote Count': '3200', 'Keywords/Tags': 'action hero sequel blockbuster', 'Release Date': '2022-07-15', 'Poster URL': 'https://image.tmdb.org/t/p/w500/example-poster-1.jpg' },
  { 'Movie ID': '2', Name: 'French Drama', Language: 'fr', Runtime: '98', 'Release Year': '2020', Genres: 'Drama', Director: 'Pierre Dupont', 'Actors/Actresses': 'Marie Claire, Jean-Luc Moreau', 'Production Company': 'Cinéma Français', 'Production Country': 'France', 'Box Office Revenue': '9500000', Budget: '4200000', 'Popularity Score': '18.6', 'Vote Average': '8.1', 'Vote Count': '1450', 'Keywords/Tags': 'drama romance family', 'Release Date': '2020-03-08', 'Poster URL': 'https://image.tmdb.org/t/p/w500/example-poster-2.jpg' },
  { 'Movie ID': '3', Name: 'Anime Fantasy', Language: 'ja', Runtime: '115', 'Release Year': '2021', Genres: 'Animation, Fantasy, Adventure', Director: 'Hiroshi Tanaka', 'Actors/Actresses': 'Yuki Sato, Kenji Nakamura', 'Production Company': 'Studio Sakura', 'Production Country': 'Japan', 'Box Office Revenue': '420000000', Budget: '95000000', 'Popularity Score': '88.3', 'Vote Average': '8.7', 'Vote Count': '5100', 'Keywords/Tags': 'anime magic coming-of-age', 'Release Date': '2021-11-12', 'Poster URL': 'https://image.tmdb.org/t/p/w500/example-poster-3.jpg' },
  { 'Movie ID': '4', Name: 'Spanish Thriller', Language: 'es', Runtime: '107', 'Release Year': '2019', Genres: 'Thriller, Mystery', Director: 'Carlos Rodríguez', 'Actors/Actresses': 'Ana López, Diego Martínez', 'Production Company': 'Cine Ibérico', 'Production Country': 'Spain', 'Box Office Revenue': '6200000', Budget: '3000000', 'Popularity Score': '24.9', 'Vote Average': '7.3', 'Vote Count': '980', 'Keywords/Tags': 'thriller suspense crime', 'Release Date': '2019-09-27', 'Poster URL': 'https://image.tmdb.org/t/p/w500/example-poster-4.jpg' },
  { 'Movie ID': '5', Name: 'Korean Romance', Language: 'ko', Runtime: '131', 'Release Year': '2023', Genres: 'Romance, Drama', Director: 'Kim Ji-young', 'Actors/Actresses': 'Park Min-jun, Lee Soo-yeon', 'Production Company': 'K-Studio Entertainment', 'Production Country': 'South Korea', 'Box Office Revenue': '55000000', Budget: '12000000', 'Popularity Score': '43.1', 'Vote Average': '8.4', 'Vote Count': '2750', 'Keywords/Tags': 'romance drama heartwarming', 'Release Date': '2023-02-14', 'Poster URL': 'https://image.tmdb.org/t/p/w500/example-poster-5.jpg' },
];

/** The committed starter template, normalized to LF. Read only to check its header (and its own rules). */
export function readTemplate(): string {
  return fs.readFileSync(TEMPLATE_PATH, 'utf8').replace(/\r\n/g, '\n');
}

export const FIXTURES = {
  /** 5 rows, ids 1–5 (BASIC_ROWS). */
  basic: () => csvFile({ header: NEW_FILE_COLUMNS, rows: BASIC_ROWS }),
  bom: () => BOM + [HEADER, csvRow('1', 'One'), csvRow('2', 'Two')].join('\n') + '\n',
  noTrailingNewline: () => [HEADER, csvRow('1', 'One'), csvRow('2', 'Two')].join('\n'),
  /** Stored in escaped form, the way sanitizeCsvValue() writes it. */
  formulaValues: () => [HEADER, csvRow('1', "'+1"), csvRow('2', "'-Ism"), csvRow('3', 'Plain')].join('\n') + '\n',
  empty: () => '',
} as const;

export type FixtureName = keyof typeof FIXTURES;

/** HEADER's columns (no cell in it is quoted, so a plain split is exact). */
export const HEADER_COLUMNS: readonly string[] = HEADER.split(',');

/** A row as a record, defaulting to csvRow('1', 'One')'s values; values are raw (unescaped). */
export function row(overrides: Record<string, string> = {}): Record<string, string> {
  return {
    'Movie ID': '1', Name: 'One', Language: 'en', Runtime: '100', 'Release Year': '2020', Genres: 'Drama',
    Director: 'Dir', 'Actors/Actresses': 'A, B', 'Production Company': 'Co', 'Production Country': 'United States of America',
    'Box Office Revenue': '0', Budget: '0', 'Popularity Score': '1', 'Vote Average': '7', 'Vote Count': '10',
    'Poster URL': '', 'Keywords/Tags': '', 'Release Date': '2020-01-01',
    ...overrides,
  };
}

export interface CsvFileSpec {
  /** Column names in file order; '' is a blank header cell (Excel's trailing `,,`). Default: HEADER. */
  header?: readonly string[];
  /** A record is written the way the app writes it (formula guard + quoting); a string is a raw line, as-is. */
  rows?: readonly (string | Record<string, string>)[];
  bom?: boolean;
  eol?: '\n' | '\r\n';
  trailingNewline?: boolean;
}

/**
 * One data line mapped onto `header` ('' = a blank column), formula-guarded the way the app writes it.
 * `quote` defaults to the app's own quoting (only where needed).
 */
export function csvLine(header: readonly string[], record: Record<string, string>, quote: (v: string) => string = escapeCsvField): string {
  return header.map((h) => quote(sanitizeCsvValue(h === '' ? '' : record[h] ?? ''))).join(',');
}

/** A catalogue file's text, built in code (see the note at the top of this file). */
export function csvFile({ header = HEADER_COLUMNS, rows = [], bom = false, eol = '\n', trailingNewline = true }: CsvFileSpec = {}): string {
  const lines = [header.map(escapeCsvField).join(','), ...rows.map((r) => (typeof r === 'string' ? r : csvLine(header, r)))];
  return (bom ? BOM : '') + lines.join(eol) + (trailingNewline ? eol : '');
}

// ── Interleaving harness (catalogue-concurrency-model) ─────────────────────

/** Yield `n` event-loop turns (setImmediate): reorders async work without a wall-clock wait. */
export async function turns(n: number): Promise<void> {
  for (let i = 0; i < n; i++) await new Promise<void>((r) => setImmediate(r));
}

export interface PausingFsHooks {
  hooks: Partial<FsHooks>;
  /** Server appends started and not yet finished (an external writer must not run under one). */
  appendsInFlight(): number;
}

/**
 * Real file-system hooks that first yield 0–3 turns (`pick` returns the count, e.g. from a seeded
 * PRNG), so the store's steps interleave differently with HTTP arrivals and external writers. No timers.
 */
export function pausingFsHooks(pick: () => number): PausingFsHooks {
  let appending = 0;
  const pause = <A extends unknown[], R>(fn: (...args: A) => Promise<R>) => async (...args: A): Promise<R> => {
    await turns(pick());
    return fn(...args);
  };
  return {
    hooks: {
      rename: pause((from: string, to: string) => fs.promises.rename(from, to)),
      stat: pause((p: string) => fs.promises.stat(p)),
      // No `sleep`: the rename-retry backoff keeps the store's real delays (~750 ms in all), because on
      // Windows a concurrent read or a virus scan can hold the file longer than a few turns.
      appendFile: async (p: string, data: string) => {
        await turns(pick());
        appending++;
        try {
          await fs.promises.appendFile(p, data, 'utf-8');
        } finally {
          appending--;
        }
      },
      copyFile: pause((from: string, to: string) => fs.promises.copyFile(from, to)),
      readdir: pause((dir: string) => fs.promises.readdir(dir)),
      unlink: pause((p: string) => fs.promises.unlink(p)),
    },
    appendsInFlight: () => appending,
  };
}

/** Move the file's mtime on by a second, so a same-size external edit still changes the fingerprint on coarse-mtime file systems. */
function bumpMtime(p: string): void {
  const st = fs.statSync(p);
  fs.utimesSync(p, st.atime, new Date(st.mtimeMs + 1000));
}

/** Another program appending a line (as a hand edit would). Synchronous, so no server code runs during it. */
export function appendRowExternally(csvPath: string, line: string): void {
  const text = fs.readFileSync(csvPath, 'utf8');
  fs.appendFileSync(csvPath, (text.endsWith('\n') ? '' : '\n') + line + '\n', 'utf8');
  bumpMtime(csvPath);
}

/**
 * Another program saving the file the way Excel does: whole new contents to a side file, renamed over
 * the catalogue. Synchronous, so no server code runs during it. Returns false (nothing changed) when
 * Windows refuses the rename because the server holds the file open; the caller yields and retries.
 */
export function rewriteExternally(csvPath: string, edit: (text: string) => string): boolean {
  const side = `${csvPath}.external`;
  fs.writeFileSync(side, edit(fs.readFileSync(csvPath, 'utf8')), 'utf8');
  try {
    fs.renameSync(side, csvPath);
  } catch (err) {
    fs.rmSync(side, { force: true });
    if (RENAME_RETRY_CODES.has((err as NodeJS.ErrnoException).code ?? '')) return false;
    throw err;
  }
  bumpMtime(csvPath);
  return true;
}

export interface TestServer {
  baseUrl: string;
  csvPath: string;
  dir: string;
  ready: Promise<void>;
  drain: () => Promise<void>;
  errors: unknown[][];
  close: () => Promise<void>;
}

/** A logger that drops everything (stores and servers built outside startServer). */
export const silentLogger = { log: () => undefined, error: () => undefined };

/** A catalogue store on `csvPath`, loaded; fails the test if the load failed. */
export async function openStore(csvPath: string): Promise<CatalogueStore> {
  const store = createCatalogueStore({ csvPath, logger: silentLogger });
  await store.ready;
  if (store.status().loadError) throw new Error(`the catalogue file no longer loads: ${csvPath}`);
  return store;
}

export interface StartOptions extends Partial<Omit<CreateAppOptions, 'csvPath'>> {
  fixture?: FixtureName;
  /** The catalogue file's text, instead of a named fixture. */
  csv?: string;
  /** Use an existing temp dir (e.g. to "restart" against the same file). */
  dir?: string;
  waitForReady?: boolean;
}

export async function startServer(opts: StartOptions = {}): Promise<TestServer> {
  const { fixture = 'basic', csv: csvText, dir: existingDir, waitForReady = true, ...appOpts } = opts;
  const dir = existingDir ?? fs.mkdtempSync(path.join(os.tmpdir(), 'movie-dash-test-'));
  const csvPath = path.join(dir, 'movies.csv');
  if (!existingDir) fs.writeFileSync(csvPath, csvText ?? FIXTURES[fixture](), 'utf8');

  const errors: unknown[][] = [];
  const { app, ready, drain } = createApp({
    csvPath,
    logger: { log: () => undefined, error: (...args: unknown[]) => { errors.push(args); } },
    ...appOpts,
  });
  const server = await listen(app, 0, '127.0.0.1');
  const { port } = server.address() as AddressInfo;
  if (waitForReady) await ready;

  return {
    baseUrl: `http://127.0.0.1:${port}`,
    csvPath,
    dir,
    ready,
    drain,
    errors,
    close: async () => {
      await new Promise<void>((resolve) => server.close(() => resolve()));
      if (!existingDir) fs.rmSync(dir, { recursive: true, force: true });
    },
  };
}

/**
 * A `startServer` that remembers every server it starts and closes them all in the calling test
 * file's `after` hook. Call once at a test file's top level: `const start = serverPool();`.
 */
export function serverPool(): typeof startServer {
  const servers: TestServer[] = [];
  after(async () => { await Promise.all(servers.map((s) => s.close())); });
  return async (...args) => {
    const s = await startServer(...args);
    servers.push(s);
    return s;
  };
}

/** An Error carrying a Node errno `code` (EPERM, EBUSY, ENOENT...), as fs failures do. */
export const errnoError = (code: string) => Object.assign(new Error(`${code}: simulated`), { code });

export const sleep = (ms = 0) => new Promise<void>((r) => setTimeout(r, ms));

export interface JsonResponse<T = unknown> {
  status: number;
  body: T;
  headers: Headers;
}

export async function request<T = unknown>(baseUrl: string, p: string, init?: RequestInit): Promise<JsonResponse<T>> {
  const res = await fetch(baseUrl + p, init);
  const text = await res.text();
  let body: unknown;
  try { body = text ? JSON.parse(text) : null; } catch { body = text; }
  return { status: res.status, body: body as T, headers: res.headers };
}

export function postJson<T = unknown>(baseUrl: string, p: string, payload: unknown): Promise<JsonResponse<T>> {
  return request<T>(baseUrl, p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) });
}

/** Raw rows as stored on disk (BOM stripped from the header, values NOT un-escaped). */
export function readCsvRows(csvPath: string): Promise<Record<string, string>[]> {
  return new Promise((resolve, reject) => {
    const rows: Record<string, string>[] = [];
    fs.createReadStream(csvPath)
      .pipe(csv({ mapHeaders: ({ header }) => header.replace(/^\uFEFF/, '') }))
      .on('data', (r: Record<string, string>) => rows.push(r))
      .on('error', reject)
      .on('end', () => resolve(rows));
  });
}

export function deferred(): { promise: Promise<void>; resolve: () => void } {
  let resolve!: () => void;
  const promise = new Promise<void>((r) => { resolve = r; });
  return { promise, resolve };
}

/**
 * A point the server reaches: a stub or fs hook calls `hit()` there, and the test awaits
 * `promise` before acting — instead of sleeping and hoping the server got that far.
 */
export function reached(): { promise: Promise<void>; hit: () => void } {
  const { promise, resolve } = deferred();
  return { promise, hit: resolve };
}

/** True if `p` is still pending after the current macrotask (a no-sleep "hasn't settled yet" check). */
export async function isPending(p: Promise<unknown>): Promise<boolean> {
  const marker = Symbol('pending');
  const winner = await Promise.race([p.then(() => undefined, () => undefined), new Promise((r) => setImmediate(() => r(marker)))]);
  return winner === marker;
}

// ── TMDB stub ──────────────────────────────────────────────────────────────

/** Shaped like an axios error, for faking the HTTP layer underneath createTmdbClient(). */
export function axiosError(status: number): Error {
  return Object.assign(new Error(`Request failed with status code ${status}`), {
    isAxiosError: true,
    response: { status },
  });
}

/** What a TmdbClient throws for an HTTP failure; use with stubTmdb(). */
export function tmdbError(status: number, path = '/stub'): TmdbRequestError {
  return new TmdbRequestError(path, status);
}

export function tmdbDetails(id: number, overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    title: `Movie ${id}`,
    original_language: 'en',
    runtime: 120,
    release_date: '2021-05-01',
    genres: [{ name: 'Action' }, { name: 'Drama' }],
    production_companies: [{ name: 'Studio A' }],
    production_countries: [{ name: 'United Kingdom' }, { name: 'United States of America' }],
    revenue: 1000,
    budget: 500,
    popularity: 9.5,
    vote_average: 7.5,
    vote_count: 100,
    poster_path: '/p.jpg',
    imdb_id: 'tt0000001',
    original_title: `Original ${id}`,
    overview: 'A crew plans\n  one last   job.',
    tagline: 'One last job.',
    belongs_to_collection: { id: 1, name: 'Heist Collection' },
    spoken_languages: [{ english_name: 'English', name: 'English' }, { english_name: '', name: 'Français' }],
    // The import asks for these in the same request (TMDB_APPEND in server/tmdbRow.ts).
    credits: TMDB_CREDITS,
    keywords: TMDB_KEYWORDS,
    videos: TMDB_VIDEOS,
    release_dates: TMDB_RELEASE_DATES,
    'watch/providers': TMDB_PROVIDERS,
    ...overrides,
  };
}

export const TMDB_CREDITS = {
  cast: [{ name: 'Actor One' }, { name: 'Actor Two' }],
  crew: [
    { name: 'Some Director', job: 'Director' },
    { name: 'Writer One', job: 'Screenplay' },
    { name: 'Writer Two', job: 'Story' },
    { name: 'A Composer', job: 'Original Music Composer' },
  ],
};

export const TMDB_KEYWORDS = { keywords: [{ name: 'heist' }, { name: 'new york' }] };

export const TMDB_VIDEOS = {
  results: [
    { site: 'YouTube', key: 'teaser1', type: 'Teaser', official: true },
    { site: 'YouTube', key: 'fanmade', type: 'Trailer', official: false },
    { site: 'YouTube', key: 'official1', type: 'Trailer', official: true },
    { site: 'Vimeo', key: 'vimeo1', type: 'Trailer', official: true },
  ],
};

export const TMDB_RELEASE_DATES = {
  results: [
    { iso_3166_1: 'US', release_dates: [{ certification: 'PG-13' }] },
    { iso_3166_1: 'IN', release_dates: [{ certification: '' }, { certification: ' UA ' }] },
  ],
};

export const TMDB_PROVIDERS = {
  results: {
    IN: {
      flatrate: [{ provider_name: 'Netflix' }],
      free: [{ provider_name: 'Free Service' }, { provider_name: 'Netflix' }],
      rent: [{ provider_name: 'Rent Store' }],
    },
    US: { flatrate: [{ provider_name: 'US Only' }] },
  },
};

/** What the canned details store in the extended columns (see tmdbDetails). */
export const EXTENDED_VALUES: Record<string, string> = {
  'IMDb ID': 'tt0000001',
  'Overview': 'A crew plans one last job.',
  'Collection': 'Heist Collection',
  'Music Director': 'A Composer',
  'Writer': 'Writer One, Writer Two',
  'Tagline': 'One last job.',
  'Spoken Languages': 'English, Français',
  'Trailer URL': 'https://www.youtube.com/watch?v=official1',
  'Certification': 'UA (IN)',
  'Streaming (IN)': 'Netflix, Free Service',
};

export type StubRoute = unknown | Error | ((params: Record<string, string>) => unknown);

export interface StubTmdb extends TmdbClient {
  calls: { path: string; params: Record<string, string> }[];
}

/**
 * TMDB client stub. Unknown `/movie/:id` paths fall back to canned details (credits, keywords,
 * videos, release dates and providers included, as the import's append_to_response asks), so imports work for any id unless a route
 * overrides them. An Error value is thrown; a function is called with the params. `delayMs` keeps requests in flight (for races).
 */
export function stubTmdb(routes: Record<string, StubRoute> = {}, delayMs = 0): StubTmdb {
  const calls: StubTmdb['calls'] = [];
  return {
    calls,
    async get<T>(p: string, params: Record<string, string> = {}): Promise<T> {
      calls.push({ path: p, params });
      if (delayMs) await new Promise((r) => setTimeout(r, delayMs));
      let route: StubRoute | undefined = routes[p];
      if (route === undefined) {
        const details = p.match(/^\/movie\/(\d+)$/);
        if (details) route = tmdbDetails(Number(details[1]));
        else throw new Error(`stubTmdb: no route for ${p}`);
      }
      if (route instanceof Error) throw route;
      return (typeof route === 'function' ? (route as (prm: Record<string, string>) => unknown)(params) : route) as T;
    },
  };
}
