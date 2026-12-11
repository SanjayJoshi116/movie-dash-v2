## 1. Sort model

- [x] 1.1 `src/utils/movieSorts.ts`: `MOVIE_SORTS`, `compareMovies(field, dir)` (unknowns last both ways, numeric/accent-insensitive collator), `sortMoviesBy(movies, sort)`, `SortState` type
- [x] 1.2 `tests/unit/movieSorts.test.ts`: unknowns last for every field in both directions, ties keep catalogue order, "Saw 2" < "Saw 10", accents/case, language by displayed name, blank text last

## 2. Address and session

- [x] 2.1 `src/utils/filterUrl.ts`: `sortToParam`/`sortFromParam`, `moviesSearch(filters, search, sort)`; `filtersFromSearch` ignores `sort`
- [x] 2.2 `tests/unit/filterUrl.test.ts`: round trip with a sort, invalid sort ignored, `sort` alone is not a filter address, parameter order fixed
- [x] 2.3 Session sort (`movieDash_moviesSort_v1`) next to `usePersistedFilters`: restored with the same rule as the filters, written on user change, blocked storage tolerated

## 3. Views

- [x] 3.1 `src/pages/Movies.tsx`: own the sort state; address sync and `prevAddress` via `moviesSearch`; pass `sort`/`onSortChange` to both views
- [x] 3.2 `src/components/MovieTable.tsx`: rows pre-sorted with `sortMoviesBy`, controlled `sortOrder`, `onChange` → `onSortChange`, hidden-column clear moved to `Movies.tsx` (render-phase, `isSortColumnHidden`: a child can't set the parent's state while rendering); drop the local sort state and the export re-sort
- [x] 3.3 `src/components/MovieCardGrid.tsx`: "Sort by" Select + direction button bound to the shared sort; remove `sortMovies`/`SortKey`

## 4. Tests and docs

- [x] 4.1 `tests/app.spec.ts`: rewrite "Movies Grid Sort" for field + direction; unrated last on ascending rating (table and grid); sort kept across a view switch, a Stats round trip and a reload; `?sort=banana` ignored; sorting adds no history; export follows the sort
- [x] 4.2 CLAUDE.md (MovieTable/MovieCardGrid sort paragraph, the address parameters list), `IDEAS.md` Batch H P1.2 / P2.1 / P3.4 marked done, `BUG_BACKLOG.md` §6 row for `movieSorts.ts`, CHANGELOG entry
- [x] 4.3 Narrowed runs (wait for the go-ahead): `npx tsx --test tests/unit/movieSorts.test.ts tests/unit/filterUrl.test.ts`, `npx eslint` on the changed files, `npm run type-check`, `npx playwright test --grep "Movies Grid Sort|Movies view and page size|Filter Persistence|Filters in the address|Movies"`
