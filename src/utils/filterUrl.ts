import type { FilterState } from '../types/movie';

// The Movies page's address carries its filters (`filters-in-url`):
//   /movies?q=nolan&lang=en&genre=Drama&genre=Crime&director=…&year=2010-2015&vote=7-10&runtime=…&revenue=…
// Only active filters appear, always in this order, so an unchanged state gives the same address.
// Lists repeat their parameter (one value each): names may contain commas.

const LIST_PARAMS = [
  ['lang', 'languages'],
  ['genre', 'genres'],
  ['director', 'directors'],
] as const;

const RANGE_PARAMS = [
  ['year', 'yearRange'],
  ['vote', 'voteRange'],
  ['runtime', 'runtimeRange'],
  ['revenue', 'revenueRange'],
] as const;

/** Every parameter this module reads; an address with none of them carries no filters. */
const FILTER_PARAMS: readonly string[] = ['q', ...LIST_PARAMS.map(([p]) => p), ...RANGE_PARAMS.map(([p]) => p)];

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
  if (search) params.append('q', search);
  for (const [param, key] of LIST_PARAMS) {
    for (const value of filters[key]) params.append(param, value);
  }
  for (const [param, key] of RANGE_PARAMS) {
    const range = filters[key];
    if (range) params.append(param, `${range[0]}-${range[1]}`);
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
  for (const [param, key] of LIST_PARAMS) {
    // Language codes are stored trimmed and lower-cased (B146), so a typed ?lang=EN matches too.
    const raw = param === 'lang' ? params.getAll(param).map((v) => v.trim().toLowerCase()) : params.getAll(param);
    const values = raw.filter((v) => v !== '');
    if (values.length > 0) filters[key] = values;
  }
  for (const [param, key] of RANGE_PARAMS) {
    const range = parseRange(params.get(param));
    if (range) filters[key] = range;
  }
  return filters;
}

/** The query string in the form `filtersToSearch` writes, for comparing an address with a state. */
export function canonicalSearch(search: string): string {
  return new URLSearchParams(search).toString();
}
