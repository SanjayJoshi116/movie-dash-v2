## Context

`MovieTable` keeps `{ columnKey, order }` in component state; each column has its own antd `sorter` (`compareByNumber` / `localeCompare`) and the table recomputes the displayed order for export by calling that sorter with antd's direction (descend = negated compare). `MovieCardGrid` keeps a `SortKey` string and its own `sortMovies` switch. `Movies.tsx` writes `filtersToSearch(...)` into the address with a REPLACE effect and compares it with `canonicalSearch(location.search)`; any parameter `filtersToSearch` doesn't write would be stripped by that effect. Session filters live under `movieDash_filters_v2`.

## Goals / Non-Goals

**Goals:** one comparator rule, one sort table, one state, in the address and the session.

**Non-Goals:** multi-column sort; sorting by fields that aren't table columns (revenue, budget, popularity — P2.6 dropped); remembering the sort across browser sessions (filters aren't either).

## Decisions

1. **`src/utils/movieSorts.ts`**: `MOVIE_SORTS: readonly { field, label, value(movie) → number | string | null }[]` — numbers from `movieNumbers()` (`id`, `runtime`, `year`, `vote`, `releaseTime`), text trimmed (blank → `null`), language → `getLanguageName()`. `compareMovies(field, dir)` returns a comparator: `null` last in both directions, numbers by subtraction, text by one module-level `Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })`, ties 0 (stable `Array.prototype.sort` keeps catalogue order). `sortMoviesBy(movies, sort)` copies and sorts. `compareByNumber` stays for other callers.
2. **Table**: columns keep `sorter` only as a flag (`sorter: true`) plus controlled `sortOrder`; the table gets `dataSource` already sorted by `sortMoviesBy` — antd's own sorting is bypassed, so "unknowns last in both directions" can't be undone by antd negating a comparator. `onChange` maps `(columnKey, order)` to `{ field, dir }` and calls the page's `onSortChange`. Export already reads the displayed rows. The hidden-column clear moves to `Movies.tsx` (render-phase, table view only), with each field's breakpoint in `MOVIE_SORTS[field].hiddenBelow`, the one source the table's `responsive` reads too. *Alternative:* pass antd a sorter that reads `sortOrder` to flip nulls — works but keeps two code paths (antd's and export's); rejected.
3. **Grid**: "Sort by" `Select` (Default order + `MOVIE_SORTS` labels) and a direction `Button` (icon + `aria-label` "Sort ascending"/"Sort descending", `aria-pressed` not used: it's an action), disabled for Default order. Default direction when picking a field: descending for vote/year/release date/runtime, ascending for text.
4. **State and address**: `Movies.tsx` owns `sort: { field, dir } | null`. `filterUrl.ts` gains `sortToParam`/`sortFromParam` (`<field>-<asc|desc>`, field from `MOVIE_SORTS`), and a page-level `moviesSearch(filters, search, sort)` that appends `sort` after the filter params; the sync effect and the `prevAddress` block use it, so Back/Forward between entries with different sorts applies the sort too. `filtersFromSearch` ignores `sort` (it isn't a filter, so `sort` alone doesn't count as "has filters").
5. **Session**: `sessionStorage` key `movieDash_moviesSort_v1`, read once when the address has no `sort` *and* no filter parameter (the same rule that restores filters), written when the user changes the sort. try/catch like the filters.
6. **Field names in the address** are stable short ids (`id`, `name`, `language`, `runtime`, `year`, `genres`, `director`, `actors`, `company`, `country`, `vote`, `released`), not column titles.

## Risks / Trade-offs

- [antd column header shows sort arrows from `sortOrder` only] → controlled `sortOrder` per column, as today.
- [Grid e2e test reads option labels] → rewritten for field + direction; dataset-agnostic expectations from `sortMoviesBy` on `fetchMovies()` rows.
- [Sorting 2k rows on each change] → one `useMemo` keyed on rows + sort, as both views already do.
- [`movie-drawer-navigation` adds `movie=`] → `moviesSearch` is the single builder it extends.
