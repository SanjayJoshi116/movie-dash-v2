import { useCallback, useState } from 'react';
import { filtersFromSearch, hasSortParam, sortFromSearch } from '../utils/filterUrl';
import { sortFromParam, sortToParam, type SortState } from '../utils/sortFields';

/** The sessionStorage key of the Movies sort (`movies-sort-model`), next to the saved filters. */
const SORT_STORAGE_KEY = 'movieDash_moviesSort_v1';

function save(sort: SortState | null) {
  try {
    if (sort) sessionStorage.setItem(SORT_STORAGE_KEY, sortToParam(sort));
    else sessionStorage.removeItem(SORT_STORAGE_KEY);
  } catch { /* storage blocked — the address still carries the sort */ }
}

/**
 * The Movies sort, kept for the tab like the filters (`usePersistedFilters`), with the same rule: an
 * address that speaks for itself (a `sort`, or any filter parameter: a drill-down, a bookmark) gives the
 * initial sort and replaces the saved one; a bare address restores the saved sort.
 */
export function usePersistedSort(search: string): [SortState | null, (sort: SortState | null) => void] {
  const [sort, setSortRaw] = useState<SortState | null>(() => {
    if (hasSortParam(search) || filtersFromSearch(search) !== null) {
      const fromAddress = sortFromSearch(search);
      save(fromAddress); // idempotent: StrictMode's double initializer call is harmless
      return fromAddress;
    }
    try {
      return sortFromParam(sessionStorage.getItem(SORT_STORAGE_KEY));
    } catch {
      return null;
    }
  });

  const setSort = useCallback((next: SortState | null) => {
    setSortRaw(next);
    save(next);
  }, []);

  return [sort, setSort];
}
