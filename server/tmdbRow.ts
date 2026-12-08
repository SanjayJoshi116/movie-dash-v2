import type { Movie } from '../src/types/movie';
import { cleanName, joinNames } from './catalogueStore';

export const TMDB_IMAGE_ORIGIN = 'https://image.tmdb.org';
export const TMDB_IMAGE_BASE = `${TMDB_IMAGE_ORIGIN}/t/p/w500`;

/** A catalogue column the `Movie` type doesn't model (the UI ignores it). */
export const KEYWORDS_COLUMN = 'Keywords/Tags';

/** The import's stamp column: set once by the import route, never part of a TMDB-built row. */
export const DATE_ADDED_COLUMN = 'Date Added';

/**
 * Columns the import fills from TMDB beyond the `Movie` type (the UI doesn't read them). Like every
 * row key, each is stored only when the file's header has that column.
 */
export const EXTRA_COLUMNS = [
  KEYWORDS_COLUMN, 'IMDb ID', 'Original Title', 'Overview', 'Collection', 'Music Director', 'Writer',
  'Tagline', 'Spoken Languages', 'Trailer URL', 'Certification', 'Streaming (IN)',
] as const;

/** One request carries everything a row needs: import and refresh both send this. */
export const TMDB_APPEND = 'credits,keywords,videos,release_dates,watch/providers';

/** `Certification` and `Streaming (IN)` are for this country; certification falls back to the US. */
const REGION = 'IN';
const CERTIFICATION_COUNTRIES = [REGION, 'US'] as const;
const WRITER_JOBS: ReadonlySet<string> = new Set(['Screenplay', 'Writer', 'Story', 'Dialogue', 'Author', 'Novel']);
const MUSIC_JOBS: ReadonlySet<string> = new Set(['Original Music Composer', 'Music', 'Music Director', 'Composer']);
const STREAMING_OFFERS = ['flatrate', 'free', 'ads'] as const;

interface TmdbNamedItem { name?: string | null }
interface TmdbCrewMember extends TmdbNamedItem { job?: string }

/** `/movie/{id}?append_to_response=${TMDB_APPEND}`; only `title` has been checked when this runs. */
export interface TmdbMovieDetails {
  title?: string;
  original_language?: string;
  runtime?: number | null;
  release_date?: string;
  genres?: TmdbNamedItem[];
  production_companies?: TmdbNamedItem[];
  production_countries?: TmdbNamedItem[];
  revenue?: number;
  budget?: number;
  popularity?: number;
  vote_average?: number;
  vote_count?: number;
  poster_path?: string | null;
  imdb_id?: unknown;
  original_title?: unknown;
  overview?: unknown;
  tagline?: unknown;
  belongs_to_collection?: unknown;
  spoken_languages?: unknown;
  credits?: unknown;
  keywords?: unknown;
  videos?: unknown;
  release_dates?: unknown;
  'watch/providers'?: unknown;
}

export type ImportRow = Movie & Record<(typeof EXTRA_COLUMNS)[number], string>;

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** A 200 that isn't a titled movie record (null body, a proxy's HTML page) must not become a blank row. */
export function isTitledDetails(value: unknown): value is TmdbMovieDetails {
  return isObject(value) && typeof value.title === 'string' && value.title.trim() !== '';
}

const list = <T>(value: unknown): T[] => (Array.isArray(value) ? value.filter(isObject) as T[] : []);
const text = (value: unknown): string => (value == null ? '' : String(value));
/**
 * TMDB sends popularity/vote average as floats. JSON.parse drops a whole number's `.0`, but
 * the stored catalogue keeps it (500+ rows read "6.0", written by Python's str()), so write it back.
 */
const float = (value: unknown): string =>
  typeof value === 'number' && Number.isInteger(value) ? value.toFixed(1) : text(value);

/** A text field of the details body; anything that isn't a string reads as missing. */
const str = (value: unknown): string => (typeof value === 'string' ? value : '');

/** A text field on one line: every run of whitespace (line breaks included) becomes one space, ends trimmed. */
const oneLine = (value: unknown): string => str(value).split(/\s+/).filter(Boolean).join(' ');

/**
 * A multi-valued cell of the first `limit` distinct names. Each name is cleaned the way `joinNames`
 * stores it before de-duplicating, so "Ann" and "Ann " count once and a duplicate can't take a slot.
 */
function distinctNames(names: Iterable<unknown>, limit = Infinity): string {
  const seen = new Set<string>();
  for (const name of names) {
    const clean = cleanName(str(name));
    if (clean !== '') seen.add(clean);
  }
  return [...seen].slice(0, limit).join(', ');
}

/** The first `limit` distinct names, in crew order, of crew members whose job is in `jobs`. */
export function crewNames(crew: unknown, jobs: ReadonlySet<string>, limit = 3): string {
  const members = list<Record<string, unknown>>(crew)
    .filter((member) => typeof member.job === 'string' && jobs.has(member.job));
  return distinctNames(members.map((member) => member.name), limit);
}

/** One YouTube watch URL: trailers before other types, then official first, TMDB's order among equals. */
export function trailerUrl(videos: unknown): string {
  const results = isObject(videos) ? list<Record<string, unknown>>(videos.results) : [];
  const rank = (v: Record<string, unknown>): number => (v.type === 'Trailer' ? 0 : 2) + (v.official === true ? 0 : 1);
  const best = results
    .filter((v) => v.site === 'YouTube' && str(v.key) !== '')
    .sort((a, b) => rank(a) - rank(b))[0]; // Array.prototype.sort is stable
  return best ? `https://www.youtube.com/watch?v=${encodeURIComponent(str(best.key))}` : '';
}

/** "<certification> (<country>)" from the first non-blank certification in India, else the US. */
export function certification(releaseDates: unknown): string {
  const countries = isObject(releaseDates) ? list<Record<string, unknown>>(releaseDates.results) : [];
  for (const country of CERTIFICATION_COUNTRIES) {
    for (const entry of countries) {
      if (entry.iso_3166_1 !== country) continue;
      for (const release of list<Record<string, unknown>>(entry.release_dates)) {
        const cert = str(release.certification).trim();
        if (cert) return `${cert} (${country})`;
      }
    }
  }
  return '';
}

/** Distinct provider names offering the movie in India by subscription, then free, then with ads. */
export function streaming(providers: unknown): string {
  const results = isObject(providers) && isObject(providers.results) ? providers.results : {};
  const offers = isObject(results[REGION]) ? results[REGION] : {};
  return distinctNames(STREAMING_OFFERS.flatMap((kind) =>
    list<Record<string, unknown>>(offers[kind]).map((provider) => provider.provider_name)));
}

/** `Date Added`: local time, "YYYY-MM-DD HH:mm", the form the stored rows already use. */
export function formatDateAdded(date: Date): string {
  const two = (n: number): string => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())} ${two(date.getHours())}:${two(date.getMinutes())}`;
}

/**
 * The catalogue row for one TMDB movie, built from the appended details response alone. Pure, so
 * it is tested without HTTP (`catalog-data-format`). Missing or malformed credits/keywords parts leave their columns empty; the
 * details' own lists are trusted like before (a malformed one throws, reaching the generic 500).
 * The extended columns (`EXTRA_COLUMNS`) are read leniently: a missing or malformed videos,
 * release_dates, watch/providers, spoken_languages or collection part leaves only its column empty.
 * `Date Added` is not here: only the import route sets it, so a refresh can never change it.
 */
export function buildImportRow(movieId: number, details: TmdbMovieDetails): ImportRow {
  const credits = isObject(details.credits) ? details.credits : {};
  const keywords = isObject(details.keywords) ? list<TmdbNamedItem>(details.keywords.keywords) : [];
  const releaseDate = text(details.release_date);
  const collection = isObject(details.belongs_to_collection) ? details.belongs_to_collection : {};
  const spoken = list<Record<string, unknown>>(details.spoken_languages)
    .map((l) => ({ name: str(l.english_name) || str(l.name) }));
  return {
    'Movie ID': String(movieId),
    'Name': text(details.title),
    'Language': text(details.original_language),
    'Runtime': text(details.runtime),
    'Release Year': releaseDate ? releaseDate.split('-')[0] : '',
    'Genres': joinNames(details.genres),
    'Director': list<TmdbCrewMember>(credits.crew).find((c) => c.job === 'Director')?.name ?? '',
    'Actors/Actresses': joinNames(list<TmdbNamedItem>(credits.cast).slice(0, 5)),
    'Production Company': joinNames(details.production_companies),
    'Production Country': joinNames(details.production_countries),
    'Box Office Revenue': text(details.revenue),
    'Budget': text(details.budget),
    'Popularity Score': float(details.popularity),
    'Vote Average': float(details.vote_average),
    'Vote Count': text(details.vote_count),
    'Poster URL': details.poster_path ? `${TMDB_IMAGE_BASE}${details.poster_path}` : '',
    [KEYWORDS_COLUMN]: joinNames(keywords),
    'Release Date': releaseDate,
    'IMDb ID': oneLine(details.imdb_id),
    'Original Title': oneLine(details.original_title),
    'Overview': oneLine(details.overview),
    'Collection': oneLine(collection.name),
    'Music Director': crewNames(credits.crew, MUSIC_JOBS),
    'Writer': crewNames(credits.crew, WRITER_JOBS),
    'Tagline': oneLine(details.tagline),
    'Spoken Languages': joinNames(spoken),
    'Trailer URL': trailerUrl(details.videos),
    'Certification': certification(details.release_dates),
    'Streaming (IN)': streaming(details['watch/providers']),
  };
}

/**
 * A stored row updated from a freshly built TMDB row: each column the row already has takes the
 * fetched value when TMDB gave one, and keeps its own otherwise, so a value TMDB no longer reports
 * never blanks a cell. `Movie ID`, `Date Added` (absent from a fetched row) and other columns the
 * TMDB row doesn't have are kept; no column is
 * added (the result has exactly the stored row's keys, matching the file's header).
 */
export function mergeRefreshed(stored: Movie, fetched: ImportRow): Movie {
  const old = stored as unknown as Record<string, string>;
  const fresh = fetched as unknown as Record<string, string | undefined>;
  const merged: Record<string, string> = {};
  for (const [key, value] of Object.entries(old)) {
    const next = fresh[key];
    merged[key] = key !== 'Movie ID' && next !== undefined && next !== '' ? next : value;
  }
  return merged as unknown as Movie;
}
