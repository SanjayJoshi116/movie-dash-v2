## 1. Pure predicate first (no behaviour change)

- [x] 1.1 `src/utils/filterMovies.ts`: move the `Movies.tsx` predicate into `matchesFilters(movie, filters, searchTerm, except?)` + `filterMovies(movies, filters, searchTerm)`; `Movies.tsx` calls it in its `useMemo`
- [x] 1.2 `tests/unit/filterMovies.test.ts`: each filter alone, unknown values never matching an active range, and for `RATING_BUCKETS`/`VOTE_BUCKETS` and the runtime buckets `countIntoBuckets(...)[i] === filterMovies(movies, { …DEFAULT_FILTERS, <range>: bucketToRange(b, step, max) }, '').length` (rows from `tests/unit/fixtures.ts`)

## 2. Facet table

- [x] 2.1 `src/types/movie.ts`: `FilterState` + `DEFAULT_FILTERS` gain `actors`, `countries`, `companies`, `keywords`, `missing`, `matchAll`
- [x] 2.2 `src/utils/filterFacets.ts`: `LIST_FACETS` (8 entries, address order), `RANGE_FACETS` (4), `MISSING_OPTIONS`, `missingFields(movie)`, cached `facetValues(movie, facet)`; `Keywords/Tags` read untyped with a string guard
- [x] 2.3 Drive from the table: `filterUrl.ts` (lists, `all`, ranges; `lang` lower-casing via `normalizeParam`), `filterChips.ts` (`isFiltersActive`, `buildFilterChips`, "(all of)" label, removing the last value drops the facet from `matchAll`), `sanitizeFilters` (new arrays, `missing` restricted to `MISSING_OPTIONS`, `matchAll` restricted to multi facet keys), `matchesFilters`
- [x] 2.4 Unit tests: `filterUrl.test.ts` (new params round-trip, `all`, unknown `missing`/`all` values dropped, old addresses keep their canonical string), `persistedFilters.test.ts` (a pre-change saved state restores with new defaults), `filterMovies.test.ts` (any vs all, empty column never matches, each missing option)

## 3. Drawer

- [x] 3.1 `FiltersDrawer.tsx`: options and selects generated from `LIST_FACETS` (Categories: Language, Genre, Director, Actor, Country, Company, Keyword; a "Data quality" section with Missing data), `optionFilterProp="label"` on all
- [x] 3.2 Any/All `Segmented` (named "<Label> match") beside each multi facet's label
- [x] 3.3 Counts while open: new `searchTerm` prop from `Movies.tsx`; per facet tally via `matchesFilters(…, except)` (no `except` in all mode); `optionRender` shows the count; `disabled` when 0 and not selected

## 4. Tests and docs

- [x] 4.1 `tests/app.spec.ts`: "Movies Advanced Filters" — actor filter lists exactly the matching rows (expected from `fetchMovies()`/mocked rows with `splitNames`), genre all vs any, a zero-count option is disabled and a selected zero-count one stays removable, missing poster/rating; "Filters in the address" — a bookmark with actor + `all=genre` + `missing` reopens with the same chips, an old `?genre=Drama&year=…` address unchanged
- [x] 4.2 `tests/a11y.spec.ts`: the `filters-drawer` scan still passes with the new controls (both themes)
- [x] 4.3 CLAUDE.md (Movies filtering paragraph, `FilterState` note, filter-URL parameter list), `IDEAS.md` Batch G P1.2/P2.1–P2.5 marked done, `BUG_BACKLOG.md` §6 notes for the touched modules, CHANGELOG entry
- [x] 4.4 Narrowed runs (wait for the go-ahead): `npx tsx --test tests/unit/filterMovies.test.ts tests/unit/filterUrl.test.ts tests/unit/persistedFilters.test.ts`, `npx eslint` on the changed files, `npm run type-check`, `npx playwright test --grep "Movies Advanced Filters|Filters in the address|Filter Persistence|Drill-down consistency"`, `npx playwright test tests/a11y.spec.ts --grep filters-drawer`, `npm run build && npm run check:bundle`
