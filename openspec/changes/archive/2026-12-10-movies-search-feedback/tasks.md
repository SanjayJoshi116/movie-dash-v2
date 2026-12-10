## 1. Search (after `movies-filter-facets`)

- [x] 1.1 `src/utils/search.ts`: `searchTokens(term)` (fold, quoted phrases, unpaired quote dropped, blanks dropped); `matchesSearch` caches the tokens with the term and requires every token in the haystack; update the doc comments
- [x] 1.2 `tests/unit/search.test.ts`: tokens across fields, order-independence, partial words, a phrase inside one field vs split across fields, an unpaired quote, only quotes/spaces = no search, existing accent/trim/language cases unchanged

## 2. Result count

- [x] 2.1 `src/pages/Movies.tsx`: an always-mounted `role="status"` line between the chips and the list: "N of T movies" while filters/search (debounced) are active, else "T movies", en-US grouping
- [x] 2.2 `src/components/FiltersDrawer.tsx`: `resultCount` prop; Done reads "Show N movies" / "Show 1 movie"

## 3. Tests and docs

- [x] 3.1 `tests/app.spec.ts`: a two-word search across fields lists `searchMatchCount` rows; a quoted phrase; the count line for no filters / a genre filter (values from `fetchMovies()`); the drawer button names the count after a filter change
- [x] 3.2 CLAUDE.md (search paragraph: tokens and phrases; Movies page count), `IDEAS.md` Batch G P1.1/P1.3 marked done, `BUG_BACKLOG.md` §6 notes, CHANGELOG entry
- [x] 3.3 Narrowed runs (wait for the go-ahead): `npx tsx --test tests/unit/search.test.ts`, `npx eslint` on the changed files, `npm run type-check`, `npx playwright test --grep "Movies|Movies Advanced Filters|Filter Persistence"`, `npx playwright test tests/a11y.spec.ts --grep "movies-table|filters-drawer"`
