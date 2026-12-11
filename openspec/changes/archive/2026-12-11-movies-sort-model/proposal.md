## Why

Sorting treats unknown values as the smallest ones: `compareByNumber` reads an unknown vote, runtime or year as 0, and the Release Date column's `localeCompare` puts blank dates first, so "Rating (Low–High)" opens with the catalogue's 303 unrated films and ascending Runtime with its 92 unknown runtimes. That breaks the project's own "0 / blank = unknown" rule that charts and filters follow. Separately, the table and the grid keep two sort models with separate state: switching views, leaving Movies or reloading loses the sort, though the view, page size and filters are all remembered now (IDEAS.md Batch H P1.2, P2.1 and P3.4's numeric collation).

## What Changes

- Unknown and blank values sort **after** known ones in both directions, for every sortable field (ID, name, language, runtime, year, genres, director, actors, company, country, vote, release date).
- Text sorts use one numeric, case- and accent-insensitive collation, so "Part 2" sorts before "Part 10". Leading articles are not skipped (the sort follows what the column shows).
- One sort model for both views: the same set of sort fields, one `{ field, direction }` state on the Movies page. The grid's Select becomes "Sort by" (the same fields as the table's sortable columns, plus "Default order") with a direction toggle; sorting a table column and switching to the grid keeps it, and back.
- The sort is part of the Movies address (`sort=vote-desc`), REPLACE-updated like filter edits, saved for the session next to the filters, and restored by a bare `/movies` the same way. An invalid `sort` value is ignored.
- The existing "a sort on a table column hidden at this width is cleared" rule stays (table view only; the grid shows its sort control).

## Capabilities

### New Capabilities

### Modified Capabilities
- `movie-browsing`: new requirements for unknowns-last sorting, a shared and remembered sort, and the sort in the address.

## Impact

- `src/utils/movieNumbers.ts` (or a new `src/utils/movieSorts.ts`): the sort table and the unknowns-last comparator; `src/utils/filterUrl.ts` (the `sort` parameter); `src/hooks/usePersistedFilters.ts` or a sibling (session sort); `src/pages/Movies.tsx` (state, address sync); `src/components/MovieTable.tsx` (controlled from props); `src/components/MovieCardGrid.tsx` (new control, local sort removed).
- Unit tests: comparator, sort table, address round trip. e2e: "Movies Grid Sort" rewritten for the new control; table sort, persistence and address suites gain cases.
- Builds on `movie-drawer-details` only through docs; independent in code. `movie-drawer-navigation` adds the `movie` parameter next to `sort`.
