import type { FilterState, ListFilterKey, Movie } from '../types/movie';
import { splitNames } from './statsHelpers';
import { movieNumbers, type MovieNumbers } from './movieNumbers';

// The Movies page's filters, declared once (`movies-filter-facets`). The address encoding
// (`filterUrl.ts`), the restore check (`sanitizeFilters`), the chips and active check
// (`filterChips.ts`), the predicate and option counts (`filterMovies.ts`) and the Filters drawer all
// read these tables. Language names come from `languages.ts`, which the landing route doesn't load,
// so that one display rule is added in `filterChips.ts` (`displayFacetValue`).

export type RangeFilterKey = 'yearRange' | 'voteRange' | 'runtimeRange' | 'revenueRange';

export interface ListFacet {
  key: ListFilterKey;
  /** Address parameter, repeated once per value. Existing names never change (bookmarks). */
  param: string;
  /** Chip prefix, and the drawer's field label unless `fieldLabel` is set. */
  label: string;
  fieldLabel?: string;
  /** The drawer's empty text; default "Any <label>". */
  placeholder?: string;
  /** Drawer section: the categories (default) or "Data quality". */
  section?: 'quality';
  /** A movie can hold several values (comma-joined column), so "match all" makes sense. */
  multi: boolean;
  /** The values a movie holds for this filter (blank values left out). */
  values: (movie: Movie) => string[];
  /** Applied to each address value on read (e.g. language codes are stored lower-cased). */
  normalizeParam?: (raw: string) => string;
  /** A fixed option set (value + display name); values outside it are dropped from saved filters and addresses. */
  options?: readonly { value: string; label: string }[];
}

export interface RangeFacet {
  key: RangeFilterKey;
  param: string;
  /** The movie's value, `null` when unknown — an unknown value never matches an active range. */
  value: (numbers: MovieNumbers) => number | null;
}

/** `Keywords/Tags` isn't a `Movie` field (the export's column set stays as it is): read it untyped. */
const KEYWORDS_COLUMN = 'Keywords/Tags';

function keywordsOf(movie: Movie): string {
  const raw = (movie as unknown as Record<string, unknown>)[KEYWORDS_COLUMN];
  return typeof raw === 'string' ? raw : '';
}

// `normalizeMovie` makes every catalogue column a string, so no `?? ''` guards below.
const single = (raw: string): string[] => {
  const v = raw.trim();
  return v === '' ? [] : [v];
};

/** Missing-data options, in drawer order, with their display names. */
export const MISSING_OPTIONS = [
  { value: 'poster', label: 'Poster' },
  { value: 'director', label: 'Director' },
  { value: 'runtime', label: 'Runtime' },
  { value: 'rating', label: 'Rating' },
  { value: 'date', label: 'Release date' },
] as const;

/** Which `MISSING_OPTIONS` values are unknown for this movie (the app's usual unknown rules). */
export function missingFields(movie: Movie): string[] {
  const { runtime, vote } = movieNumbers(movie);
  const out: string[] = [];
  if ((movie['Poster URL'] ?? '').trim() === '') out.push('poster'); // the one optional Movie field
  if (movie.Director.trim() === '') out.push('director');
  if (runtime === null) out.push('runtime');
  if (vote === null) out.push('rating');
  if (movie['Release Date'].trim() === '') out.push('date');
  return out;
}

/** Every list filter, in address order (existing parameters first, so old addresses keep their form). */
export const LIST_FACETS: readonly ListFacet[] = [
  { key: 'languages', param: 'lang', label: 'Language', multi: false, values: (m) => single(m.Language), normalizeParam: (v) => v.trim().toLowerCase() },
  { key: 'genres', param: 'genre', label: 'Genre', multi: true, values: (m) => splitNames(m.Genres) },
  { key: 'directors', param: 'director', label: 'Director', multi: false, values: (m) => single(m.Director) },
  { key: 'actors', param: 'actor', label: 'Actor', multi: true, values: (m) => splitNames(m['Actors/Actresses']) },
  { key: 'countries', param: 'country', label: 'Country', multi: true, values: (m) => splitNames(m['Production Country']) },
  { key: 'companies', param: 'company', label: 'Company', multi: true, values: (m) => splitNames(m['Production Company']) },
  { key: 'keywords', param: 'keyword', label: 'Keyword', multi: true, values: (m) => splitNames(keywordsOf(m)) },
  {
    key: 'missing', param: 'missing', label: 'Missing', fieldLabel: 'Missing data', placeholder: 'Any movie', section: 'quality',
    multi: false, values: missingFields, options: MISSING_OPTIONS,
  },
];

/** Every range filter, in address order. */
export const RANGE_FACETS: readonly RangeFacet[] = [
  { key: 'yearRange', param: 'year', value: (n) => n.year },
  { key: 'voteRange', param: 'vote', value: (n) => n.vote },
  { key: 'runtimeRange', param: 'runtime', value: (n) => n.runtime },
  { key: 'revenueRange', param: 'revenue', value: (n) => n.revenue },
];

/** The address parameter that lists the filters in "all" mode (`all=genre&all=actor`). */
export const MATCH_ALL_PARAM = 'all';

// Distinct values per movie object and filter, computed on first use. Movie objects are replaced
// (not mutated) when the catalogue reloads, so an entry never goes stale. The drawer's option
// counts read these many times per render.
const valueCache = new WeakMap<Movie, Partial<Record<ListFilterKey, string[]>>>();

export function facetValues(movie: Movie, facet: ListFacet): string[] {
  let entry = valueCache.get(movie);
  if (!entry) valueCache.set(movie, (entry = {}));
  return (entry[facet.key] ??= [...new Set(facet.values(movie))]);
}

/**
 * Whether this list filter is in "all" mode: the one rule for the predicate, the address and the
 * restore check. Only a multi-valued filter with a selection has a mode.
 */
export function isMatchAll(filters: FilterState, facet: ListFacet): boolean {
  return facet.multi && filters[facet.key].length > 0 && filters.matchAll.includes(facet.key);
}

/**
 * `filters` with this list filter's selection replaced. Emptying a filter also drops its "all"
 * mode, so an empty filter never leaves a mode behind.
 */
export function withListValues(filters: FilterState, key: ListFilterKey, values: string[]): FilterState {
  const matchAll = values.length === 0 && filters.matchAll.includes(key)
    ? filters.matchAll.filter((k) => k !== key)
    : filters.matchAll;
  return { ...filters, [key]: values, matchAll };
}

/** `filters` with this list filter switched to "all" (`true`) or "any" mode. */
export function withMatchAll(filters: FilterState, key: ListFilterKey, all: boolean): FilterState {
  const others = filters.matchAll.filter((k) => k !== key);
  return { ...filters, matchAll: all ? [...others, key] : others };
}
