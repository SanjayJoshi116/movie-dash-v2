import { useState, useCallback } from 'react';
import type { FilterState, ListFilterKey } from '../types/movie';
import { filtersFromSearch } from '../utils/filterUrl';
import { LIST_FACETS, RANGE_FACETS, isMatchAll } from '../utils/filterFacets';

const OLD_STORAGE_KEY = 'movieDash_filters_v1';
/** The sessionStorage key of the saved Movies filters (exported for the e2e tests). */
export const STORAGE_KEY = 'movieDash_filters_v2';

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((v) => typeof v === 'string');
}

function isRange(value: unknown): value is [number, number] {
  return Array.isArray(value) && value.length === 2
    && value.every((v) => typeof v === 'number' && Number.isFinite(v))
    && value[0] <= value[1];
}

/**
 * Field-by-field shape check of filters restored from sessionStorage: a corrupted or stale field
 * falls back to its default instead of crashing the Movies page (e.g. `genres: null` used to throw
 * on `.length`); valid fields are kept. Range clamping against the data happens in Movies.tsx,
 * since this hook doesn't know the data.
 */
export function sanitizeFilters(raw: unknown, defaults: FilterState): FilterState {
  if (typeof raw !== 'object' || raw === null) return defaults;
  const r = raw as Record<string, unknown>;
  const range = (v: unknown, fallback: [number, number] | null) => (v === null ? null : isRange(v) ? v : fallback);
  const sanitized: FilterState = { ...defaults, search: typeof r.search === 'string' ? r.search : defaults.search };
  for (const facet of LIST_FACETS) {
    const v = r[facet.key];
    // A field missing (filters saved before it existed) or malformed keeps its default; values
    // outside a fixed option set (missing data) and repeats (`?genre=a&genre=a`) are dropped.
    const values = [...new Set(isStringArray(v) ? v : defaults[facet.key])];
    sanitized[facet.key] = facet.options ? values.filter((x) => facet.options!.some((o) => o.value === x)) : values;
  }
  for (const facet of RANGE_FACETS) {
    sanitized[facet.key] = range(r[facet.key], defaults[facet.key]);
  }
  // Only the modes that apply ("all" on a multi-valued filter with a selection).
  const saved = { ...sanitized, matchAll: (isStringArray(r.matchAll) ? r.matchAll : defaults.matchAll) as ListFilterKey[] };
  sanitized.matchAll = LIST_FACETS.filter((f) => isMatchAll(saved, f)).map((f) => f.key);
  return sanitized;
}

/**
 * The filters an address carries (`filtersFromSearch`), merged over `defaults` and sanitized (anyone
 * can write an address); `null` when it has no filter parameter.
 */
export function filtersFromAddress(search: string, defaults: FilterState): FilterState | null {
  const parsed = filtersFromSearch(search);
  return parsed && sanitizeFilters({ ...defaults, ...parsed }, defaults);
}

/**
 * Movies page filters, kept in sessionStorage for the tab. The filters the page's address carries
 * (`filtersFromAddress`, e.g. a drill-down or a bookmark) become the initial state and replace the
 * saved filters, so those never render first. Without any, the saved filters are restored.
 */
export function usePersistedFilters(
  defaults: FilterState,
  addressFilters?: FilterState | null,
): [FilterState, (f: FilterState) => void] {
  const [filters, setFiltersRaw] = useState<FilterState>(() => {
    // Own try: a throwing localStorage (blocked site data) must not skip the sessionStorage read.
    try {
      localStorage.removeItem(OLD_STORAGE_KEY);
    } catch { /* localStorage blocked — nothing to clean up */ }
    if (addressFilters) {
      // Idempotent, so StrictMode's double initializer call is harmless.
      try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(addressFilters));
      } catch { /* ignore quota errors */ }
      return addressFilters;
    }
    try {
      const stored = sessionStorage.getItem(STORAGE_KEY);
      if (stored) return sanitizeFilters(JSON.parse(stored), defaults);
    } catch { /* ignore parse errors or private-browsing restrictions */ }
    return defaults;
  });

  const setFilters = useCallback((next: FilterState) => {
    setFiltersRaw(next);
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch { /* ignore quota errors */ }
  }, []);

  return [filters, setFilters];
}
