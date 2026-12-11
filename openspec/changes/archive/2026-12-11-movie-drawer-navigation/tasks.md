## 1. Address

- [x] 1.1 `src/utils/filterUrl.ts`: `movie` parameter in `moviesSearch` (validated, last), ignored by `filtersFromSearch`; unit tests in `tests/unit/filterUrl.test.ts` (round trip, `movie` alone is not a filter address, invalid id dropped)
- [x] 1.2 `src/pages/Movies.tsx`: drawer movie derived from the address; open (PUSH + `movieOpened` state), close (Back or REPLACE), sync effect keeps `movie`; "Movie not found" `Alert` + REPLACE after the first load

## 2. Links and browsing

- [x] 2.1 `MovieTable` / `MovieCardGrid`: name `<a className="movie-name-button" href>` with plain-click bubble, modifier-click pass-through; same accessible name and `aria-describedby`
- [x] 2.2 `Movies.tsx` + `MovieDrawer`: `browse` prop from the displayed order (`sortedMovies`), Previous/Next buttons, "N of M", ←/→ keys outside text fields, REPLACE on step

## 3. Drill-down

- [x] 3.1 `MovieDrawer`: director, genre, actor, company, country, keyword values as drill-down buttons via `useDrillDown()` (works in the Dashboard drawer too)

## 4. Tests and docs

- [x] 4.1 `tests/helpers.ts` + specs: name buttons → links (`movieCards`, grid sort and drawer tests); new tests: Back closes, reload reopens with filters, unknown id notice, `?movie=` alone restores session filters, Ctrl-click opens a new page and no drawer, Next/Previous order and "2 of N", → key, one Back after stepping, director drill-down from Movies and genre drill-down from the Dashboard drawer
- [x] 4.2 `tests/a11y.spec.ts`: table, grid and drawer scans still clean with links and drill-down buttons
- [x] 4.3 CLAUDE.md (Movies drawer/address paragraph, e2e helpers, accessibility conventions on name controls), `IDEAS.md` Batch H P2.2 / P2.3 / P2.4 marked done, `BUG_BACKLOG.md` §6 notes, CHANGELOG entry
- [x] 4.4 Narrowed runs (wait for the go-ahead): `npx tsx --test tests/unit/filterUrl.test.ts`, `npx eslint` on the changed files, `npm run type-check`, `npm run build && npm run check:bundle`, `npx playwright test --grep "Movies|Dashboard|Filters in the address|Filter Persistence|Mobile"`, `npx playwright test tests/a11y.spec.ts --grep "movies|dashboard"`
