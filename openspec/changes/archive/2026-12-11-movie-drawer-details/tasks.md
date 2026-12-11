## 1. Column names and pure helpers

- [x] 1.1 `src/types/movie.ts`: move `EXTRA_COLUMNS`, `KEYWORDS_COLUMN` and the `Date Added` column name here; `server/tmdbRow.ts` re-exports them (server imports unchanged); `npm run type-check:server` still passes
- [x] 1.2 `src/utils/movieDetails.ts`: `movieDetails(movie)` (sections, blanks dropped, Original Title only when different, keywords via `splitNames`, money via `movieNumbers` + `formatRevenue` / "Unknown", Other fields in key order) and `movieLinks(movie)` (allow-listed TMDB / IMDb / YouTube, rebuilt from parts)
- [x] 1.3 `tests/unit/movieDetails.test.ts`: every section rule, unknown revenue/budget, other fields excluding known and `Date Added`, link patterns incl. `javascript:`, other hosts, `http:`, a `v` with odd characters, a non-numeric id

## 2. Drawer

- [x] 2.1 `src/components/MovieDrawer.tsx`: render the sections (keep the poster header, Refresh/Delete footer, vote tag and "Not rated" rules), clamped expandable Overview, the links row with "(opens in a new tab)" names
- [x] 2.2 `src/utils/glassDrawer.ts` + `index.css` variables: shared header/body/mask styles and the label/content backgrounds; use them in `MovieDrawer` and `FiltersDrawer`; title colour `var(--text-primary)`

## 3. Tests and docs

- [x] 3.1 `tests/app.spec.ts`: a mocked row with extended columns shows overview, writer, keyword tags, certification, the three links with the right `href`/`target`/`rel`; a row without them shows no empty rows; "Other fields" for an extra key; unknown revenue reads "Unknown"
- [x] 3.2 `tests/a11y.spec.ts`: the drawer scan uses a mocked row with all fields (both themes)
- [x] 3.3 CLAUDE.md (drawer paragraph, column lists location), `IDEAS.md` Batch H P1.1 / P1.3 (drawer part) / P3.5 marked done, `BUG_BACKLOG.md` §6 row for `movieDetails.ts` and `glassDrawer.ts`, CHANGELOG entry
- [x] 3.4 Narrowed runs (wait for the go-ahead): `npx tsx --test tests/unit/movieDetails.test.ts`, `npx eslint` on the changed files, `npm run type-check`, `npm run type-check:server`, `npm run build && npm run check:bundle`, `npx playwright test --grep "Movies|Mobile"` (drawer tests), `npx playwright test tests/a11y.spec.ts --grep "drawer"`
