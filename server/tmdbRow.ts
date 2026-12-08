import type { Movie } from '../src/types/movie';
import { joinNames } from './catalogueStore';

export const TMDB_IMAGE_ORIGIN = 'https://image.tmdb.org';
export const TMDB_IMAGE_BASE = `${TMDB_IMAGE_ORIGIN}/t/p/w500`;

/** The catalogue column the offline tools fill and the `Movie` type doesn't model (the UI ignores it). */
export const KEYWORDS_COLUMN = 'Keywords/Tags';

interface TmdbNamedItem { name?: string | null }
interface TmdbCrewMember extends TmdbNamedItem { job?: string }

/** `/movie/{id}?append_to_response=credits,keywords`; only `title` has been checked when this runs. */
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
  credits?: unknown;
  keywords?: unknown;
}

export type ImportRow = Movie & { [KEYWORDS_COLUMN]: string };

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
 * movie-search.py (Python's str()) keeps it, as 500+ stored rows show ("6.0"), so write it back.
 */
const float = (value: unknown): string =>
  typeof value === 'number' && Number.isInteger(value) ? value.toFixed(1) : text(value);

/**
 * The catalogue row for one TMDB movie, built from the appended details response alone. Pure, so
 * tests can compare it with movie-search.py's `build_row` (the two writers must agree,
 * `catalog-data-format`). Missing or malformed credits/keywords parts leave their columns empty; the
 * details' own lists are trusted like before (a malformed one throws, reaching the generic 500).
 */
export function buildImportRow(movieId: number, details: TmdbMovieDetails): ImportRow {
  const credits = isObject(details.credits) ? details.credits : {};
  const keywords = isObject(details.keywords) ? list<TmdbNamedItem>(details.keywords.keywords) : [];
  const releaseDate = text(details.release_date);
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
  };
}

/**
 * A stored row updated from a freshly built TMDB row: each column the row already has takes the
 * fetched value when TMDB gave one, and keeps its own otherwise, so a value TMDB no longer reports
 * never blanks a cell. `Movie ID` and columns the import doesn't produce are kept; no column is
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
