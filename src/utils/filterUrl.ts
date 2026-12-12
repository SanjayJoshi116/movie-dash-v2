import type { FilterState, ListFilterKey } from '../types/movie';
import { LIST_FACETS, MATCH_ALL_PARAM, RANGE_FACETS, isMatchAll } from './filterFacets';
import { searchTokens } from './searchTokens';
import { sortFromParam, sortToParam, type SortState } from './sortFields';

/** The Movies address's sort parameter (`movies-sort-model`). */
const SORT_PARAM = 'sort';
/** The open movie's id (`movie-drawer-navigation`); the server's id rule: 1–32 characters, no whitespace. */
const MOVIE_PARAM = 'movie';
const MOVIE_ID = /^\S{1,32}$/;

// The Movies page's address carries its filters (`filters-in-url`, `movies-filter-facets`):
//   /movies?q=nolan&lang=en&genre=Drama&genre=Crime&director=…&actor=…&country=…&company=…&keyword=…
//          &missing=poster&all=genre&year=2010-2015&vote=7-10&runtime=…&revenue=…
// Only active filters appear, always in this order (`LIST_FACETS`, then `all`, then
// `RANGE_FACETS`), so an unchanged state gives the same address. Lists repeat their parameter (one
// value each): names may contain commas. `all` names the list filters in "all" mode by parameter.

/** Every parameter that carries a filter; an address with none of them carries no filters. `all`
 *  alone is a mode without a filter, so it doesn't count. */
const FILTER_PARAMS: readonly string[] = ['q', ...LIST_FACETS.map((f) => f.param), ...RANGE_FACETS.map((f) => f.param)];

const NUMBER = /^\d+(\.\d+)?$/;

function parseRange(raw: string | null): [number, number] | undefined {
  if (raw === null) return undefined;
  const parts = raw.split('-');
  if (parts.length !== 2 || !parts.every((p) => NUMBER.test(p))) return undefined;
  const [lo, hi] = parts.map(Number);
  return lo <= hi ? [lo, hi] : undefined;
}

/**
 * The query string (without `?`) for these filters; `''` when none is active. `search` is the search
 * text to write: the Movies page passes its trimmed, debounced search, not the box's raw value.
 */
export function filtersToSearch(filters: FilterState, search = filters.search.trim()): string {
  const params = new URLSearchParams();
  // A search with no words (blank, only quotes) is no search, as for `isFiltersActive`.
  if (searchTokens(search).length > 0) params.append('q', search);
  for (const facet of LIST_FACETS) {
    for (const value of filters[facet.key]) params.append(facet.param, value);
  }
  for (const facet of LIST_FACETS) {
    if (isMatchAll(filters, facet)) params.append(MATCH_ALL_PARAM, facet.param);
  }
  for (const range of RANGE_FACETS) {
    const bounds = filters[range.key];
    if (bounds) params.append(range.param, `${bounds[0]}-${bounds[1]}`);
  }
  return params.toString();
}

/**
 * The filters an address carries, or `null` when it has no filter parameter at all (then the
 * session's saved filters apply). A parameter with an invalid value is left out, so that filter
 * keeps its default; unknown parameters are ignored. The result is untrusted input: callers go
 * through `filtersFromAddress` (merged over the defaults, sanitized).
 */
export function filtersFromSearch(search: string): Partial<FilterState> | null {
  const params = new URLSearchParams(search);
  if (!FILTER_PARAMS.some((p) => params.has(p))) return null;
  const filters: Partial<FilterState> = {};
  const q = params.get('q');
  if (q !== null) filters.search = q;
  for (const facet of LIST_FACETS) {
    // Language codes are stored trimmed and lower-cased (B146), so a typed ?lang=EN matches too.
    const raw = params.getAll(facet.param);
    const values = (facet.normalizeParam ? raw.map(facet.normalizeParam) : raw).filter((v) => v !== '');
    if (values.length > 0) filters[facet.key] = values;
  }
  const matchAll: ListFilterKey[] = [];
  for (const param of params.getAll(MATCH_ALL_PARAM)) {
    const facet = LIST_FACETS.find((f) => f.multi && f.param === param);
    if (facet && !matchAll.includes(facet.key)) matchAll.push(facet.key);
  }
  if (matchAll.length > 0) filters.matchAll = matchAll;
  for (const range of RANGE_FACETS) {
    const bounds = parseRange(params.get(range.param));
    if (bounds) filters[range.key] = bounds;
  }
  return filters;
}

/** The query string in the form `filtersToSearch` writes, for comparing an address with a state. */
export function canonicalSearch(search: string): string {
  return new URLSearchParams(search).toString();
}

/**
 * The Movies page's whole query string (without `?`): its filters (`filtersToSearch`), then `sort`
 * (`movies-sort-model`), then the open movie (`movie-drawer-navigation`). Neither is a filter:
 * `filtersFromSearch` ignores them, so an address with only those still restores the session's filters.
 */
export function moviesSearch(filters: FilterState, search: string, sort: SortState | null, movieId: string | null = null): string {
  const params = new URLSearchParams(filtersToSearch(filters, search));
  if (sort) params.append(SORT_PARAM, sortToParam(sort));
  if (movieId !== null && MOVIE_ID.test(movieId)) params.append(MOVIE_PARAM, movieId);
  return params.toString();
}

/**
 * The Stats page's query string (without `?`, `stats-scope-in-address`): `tab` first, then the scope
 * in the Movies filter format (`filtersToSearch`, the trimmed `filters.search`). An unscoped page is
 * exactly `tab=<key>`. Movies-only parameters (`sort`, `movie`) are never written.
 */
/** The Stats tab a bare or unknown `?tab=` shows; the nav link points at its address. */
export const DEFAULT_STATS_TAB = 'overview';

export function statsSearch(tab: string, filters: FilterState): string {
  const scope = filtersToSearch(filters);
  const tabParam = `tab=${encodeURIComponent(tab)}`;
  return scope === '' ? tabParam : `${tabParam}&${scope}`;
}

/** Whether `id` can name the open movie in an address (other ids open without one). */
export function isAddressableMovieId(id: string): boolean {
  return MOVIE_ID.test(id);
}

/** The open movie's id an address names, or `null` (none, or not a possible id). */
export function movieIdFromSearch(search: string): string | null {
  const id = new URLSearchParams(search).get(MOVIE_PARAM);
  return id !== null && MOVIE_ID.test(id) ? id : null;
}

/** The sort an address names (`sort=vote-desc`), or `null` when it has none or an invalid one. */
export function sortFromSearch(search: string): SortState | null {
  return sortFromParam(new URLSearchParams(search).get(SORT_PARAM));
}

/** Whether an address names a sort at all (valid or not): then the session's sort doesn't apply. */
export const hasSortParam = (search: string): boolean => new URLSearchParams(search).has(SORT_PARAM);
