// Records one real TMDB details response for the import tests (api-contract-types). Manual only,
// never in CI: it needs TMDB_API_KEY (from .env) and calls TMDB once.
//
//   npm run record:tmdb            # the default film
//   npm run record:tmdb -- 603     # another TMDB movie id
//
// It asks with the import's exact append_to_response (TMDB_APPEND), refuses to write unless the
// response fills every column the import stores (so the fixture exercises all of them), trims the
// long lists, and writes server/__tests__/fixtures/tmdb-details.json. Only the response body is
// written: never the request URL or headers, which carry the key. Re-record only on purpose; when
// TMDB changes a field, tmdbRow.test.ts failing on a fresh recording is the signal.
import fs from 'node:fs';
import path from 'node:path';
import { loadEnvFile } from '../server/bootstrap';
import { createTmdbClient } from '../server/tmdb';
import { buildImportRow, isTitledDetails, TMDB_APPEND } from '../server/tmdbRow';
import { cleanName, NEW_FILE_COLUMNS } from '../server/catalogueStore';
import { DATE_ADDED_COLUMN, KEYWORDS_COLUMN } from '../src/types/movie';

/** The Dark Knight: a collection, a tagline, writers, a composer, a YouTube trailer and certifications. */
const DEFAULT_ID = 155;
const OUT = path.join(process.cwd(), 'server', '__tests__', 'fixtures', 'tmdb-details.json');
const CAST_MAX = 10;
const KEYWORDS_MAX = 10;
const VIDEOS_MAX = 5;

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const arr = (v: unknown): Obj[] => (Array.isArray(v) ? v.filter(isObj) : []);

/** The columns the import fills (Date Added is the route's, not the builder's). */
const FILLED_COLUMNS = NEW_FILE_COLUMNS.filter((c) => c !== DATE_ADDED_COLUMN);

function emptyColumns(row: Record<string, string>): string[] {
  return FILLED_COLUMNS.filter((c) => (row[c] ?? '').trim() === '');
}

/** The response with long lists cut down; every value the import reads is kept. */
function trim(details: Obj, row: Record<string, string>): Obj {
  const credits = isObj(details.credits) ? details.credits : {};
  // Crew: the directors and the writers/composers the row names (crew order kept, so the same ones win).
  const named = new Set([...row.Writer.split(', '), ...row['Music Director'].split(', ')]);
  const crew = arr(credits.crew).filter((m) => m.job === 'Director' || named.has(cleanName(String(m.name ?? ''))));
  const keywords = isObj(details.keywords) ? arr(details.keywords.keywords).slice(0, KEYWORDS_MAX) : [];
  // Videos: the chosen trailer plus the first others, in TMDB's order (the pick is order-sensitive among equals).
  const videos = isObj(details.videos) ? arr(details.videos.results) : [];
  const trailerKey = new URL(row['Trailer URL']).searchParams.get('v');
  const chosen = videos.find((v) => v.key === trailerKey);
  const keptVideos = videos.filter((v) => v === chosen || videos.indexOf(v) < VIDEOS_MAX - 1);
  const releaseDates = isObj(details.release_dates) ? arr(details.release_dates.results) : [];
  const providers = isObj(details['watch/providers']) && isObj(details['watch/providers'].results)
    ? details['watch/providers'].results : {};
  return {
    ...details,
    credits: { ...credits, cast: arr(credits.cast).slice(0, CAST_MAX), crew },
    keywords: { keywords },
    videos: { results: keptVideos },
    release_dates: { results: releaseDates.filter((r) => r.iso_3166_1 === 'IN' || r.iso_3166_1 === 'US') },
    'watch/providers': { results: isObj(providers.IN) ? { IN: providers.IN } : {} },
  };
}

async function main(): Promise<void> {
  const arg = process.argv[2];
  const id = arg === undefined ? DEFAULT_ID : Number(arg);
  if (!Number.isInteger(id) || id <= 0) throw new Error(`Not a TMDB movie id: ${arg}`);
  // No .env is fine: the key may come from the environment itself.
  loadEnvFile(path.join(process.cwd(), '.env'));
  const apiKey = process.env.TMDB_API_KEY?.trim();
  if (!apiKey) throw new Error('TMDB_API_KEY is not set (in .env or the environment)');

  const details = await createTmdbClient({ apiKey }).get<unknown>(`/movie/${id}`, { append_to_response: TMDB_APPEND });
  if (!isTitledDetails(details) || !isObj(details)) throw new Error(`/movie/${id} returned no usable movie record`);

  const row = buildImportRow(id, details) as unknown as Record<string, string>;
  const missing = emptyColumns(row);
  if (missing.length) throw new Error(`Film ${id} leaves columns empty (${missing.join(', ')}); pick a film that fills them all`);

  const trimmed = trim(details, row);
  const after = buildImportRow(id, trimmed as Parameters<typeof buildImportRow>[1]) as unknown as Record<string, string>;
  // Trimming may only shorten the keyword list; every other column must come out the same.
  const changed = FILLED_COLUMNS.filter((c) => c !== KEYWORDS_COLUMN && after[c] !== row[c]);
  if (changed.length) throw new Error(`Trimming changed ${changed.join(', ')}; fix trim() before recording`);
  if (emptyColumns(after).length) throw new Error('Trimming emptied a column; fix trim() before recording');

  const text = `${JSON.stringify(trimmed, null, 2)}\n`;
  if (/api_key/i.test(text) || text.includes(apiKey)) throw new Error('The response mentions the API key; not writing it');
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, text, 'utf8');
  console.log(`Wrote ${path.relative(process.cwd(), OUT)}: "${row.Name}" (${id}), ${text.length} bytes`);
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
