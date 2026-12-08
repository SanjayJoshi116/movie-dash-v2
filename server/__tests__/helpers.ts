// Shared test harness for the Express server. Every test runs createApp() against a CSV in its
// own temp directory — never src/movies.csv. Fixtures are built in code (not checked-in .csv
// files) because git's autocrlf would silently rewrite their line endings / trailing newlines.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import { after } from 'node:test';
import csv from 'csv-parser';
import { createApp, type CreateAppOptions } from '../app';
import { listen } from '../bootstrap';
import { TmdbRequestError, type TmdbClient } from '../tmdb';

export const HEADER = 'Movie ID,Name,Language,Runtime,Release Year,Genres,Director,Actors/Actresses,Production Company,Production Country,Box Office Revenue,Budget,Popularity Score,Vote Average,Vote Count,Poster URL,Keywords/Tags,Release Date';

export function csvRow(id: string, name: string): string {
  return `${id},${name},en,100,2020,Drama,Dir,"A, B",Co,United States of America,0,0,1,7,10,,,2020-01-01`;
}

const TEMPLATE_PATH = path.join(__dirname, '..', '..', 'public', 'movies.template.csv');

// Built from its code point, not an escape (see CLAUDE.md "Known gotchas").
export const BOM = String.fromCharCode(0xfeff);

export const FIXTURES = {
  /** The committed template (5 rows, ids 1–5), normalized to LF. */
  basic: () => fs.readFileSync(TEMPLATE_PATH, 'utf8').replace(/\r\n/g, '\n'),
  bom: () => BOM + [HEADER, csvRow('1', 'One'), csvRow('2', 'Two')].join('\n') + '\n',
  noTrailingNewline: () => [HEADER, csvRow('1', 'One'), csvRow('2', 'Two')].join('\n'),
  /** Stored in escaped form, the way sanitizeCsvValue() writes it. */
  formulaValues: () => [HEADER, csvRow('1', "'+1"), csvRow('2', "'-Ism"), csvRow('3', 'Plain')].join('\n') + '\n',
  empty: () => '',
} as const;

export type FixtureName = keyof typeof FIXTURES;

export interface TestServer {
  baseUrl: string;
  csvPath: string;
  dir: string;
  ready: Promise<void>;
  drain: () => Promise<void>;
  errors: unknown[][];
  close: () => Promise<void>;
}

export interface StartOptions extends Partial<Omit<CreateAppOptions, 'csvPath'>> {
  fixture?: FixtureName;
  /** Use an existing temp dir (e.g. to "restart" against the same file). */
  dir?: string;
  waitForReady?: boolean;
}

export async function startServer(opts: StartOptions = {}): Promise<TestServer> {
  const { fixture = 'basic', dir: existingDir, waitForReady = true, ...appOpts } = opts;
  const dir = existingDir ?? fs.mkdtempSync(path.join(os.tmpdir(), 'movie-dash-test-'));
  const csvPath = path.join(dir, 'movies.csv');
  if (!existingDir) fs.writeFileSync(csvPath, FIXTURES[fixture](), 'utf8');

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
