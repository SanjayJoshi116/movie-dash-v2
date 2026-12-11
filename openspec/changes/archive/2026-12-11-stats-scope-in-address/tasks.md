## 1. Pure helpers

- [x] 1.1 `src/utils/filterUrl.ts`: `statsSearch(tab, filters)` (`tab` first, then `filtersToSearch`'s parameters); `tests/unit/filterUrl.test.ts`: unscoped is `?tab=x`, parameter order, `sort`/`movie` not written
- [x] 1.2 `src/utils/drilldownScope.ts`: `mergeDrilldown(scope, preset)` → `ok` / `empty` / `inexpressible` per design decision 4
- [x] 1.3 `tests/unit/drilldownScope.test.ts`: no scope; range intersections (overlap, none, one side null); list facet with empty scope, "all" scope, one-value "any" scope (same value, other value on a multi and on a single-valued facet), multi-value "any" scope (inside, outside); the scope's search kept

## 2. Drill-down context

- [x] 2.1 `src/contexts/DrilldownContext.tsx`: provider takes `scope: FilterState | null` and `onInexpressible`; `useDrillDown()` uses `mergeDrilldown` and navigates only on `ok`; Dashboard (no provider) unchanged

## 3. Stats page

- [x] 3.1 `src/pages/Stats.tsx`: derive the scope from the address; shown year range clamped in render; `scopedMovies = filterMovies(movies, shownScope, search)`; one `replace` effect writing `statsSearch(activeTab, shownScope)`; remove `yearRange` state and the `prevBounds` block
- [x] 3.2 Slider commit, Reset, chip removal and Clear all navigate with `replace`; chips via `ActiveFilters` with the year range left out (decision 6)
- [x] 3.3 Count beside the range becomes a `Link` to `/movies` with the same scope
- [x] 3.4 Inexpressible drill-down `Alert` above the tabs (closable; cleared on the next scope change)
- [x] 3.5 Empty state covers any scope ("No movies match this scope", "Clear scope"); chips and slider stay visible

## 4. Movies page

- [x] 4.1 `src/pages/Movies.tsx`: "Stats for these N movies" button beside Export while `filtersActive`, pushing `/stats` + `statsSearch('overview', …)` with the debounced search

## 5. Tests and docs

- [x] 5.1 `tests/app.spec.ts` new suite "Stats scope": year commit writes `year=` without a history entry; Back after a drill-down restores the range; reload of a scoped address; `year=banana&genre=Drama` ignores the year; out-of-data range corrected; Movies button opens a scoped Stats with the right count and chips; removing a chip updates charts and address; count link opens Movies with the same list; inexpressible click shows the alert and stays; inside-scope click drills down; empty scope state
- [x] 5.2 `tests/a11y.spec.ts`: scan a scoped Stats page with chips (both themes)
- [x] 5.3 CLAUDE.md (Stats paragraph, drill-down paragraph, address parameters), README / features.txt Stats sections, `IDEAS.md` Batch I1 P1.2 and P2.4 marked done, `BUG_BACKLOG.md` §6 row for `drilldownScope.ts`, CHANGELOG
- [x] 5.4 Narrowed runs (wait for the go-ahead) — done 2026-12-11 (unit 115/115, server routes 32/32, lint + type-check + build + `check:bundle` OK, e2e 181 + 15 Chromium incl. the Stats a11y scans; failures were test bugs B292 or load flakes that passed alone): `npx tsx --test tests/unit/drilldownScope.test.ts tests/unit/filterUrl.test.ts`, `npx eslint` on the changed files, `npm run type-check`, `npm run build && npm run check:bundle`, `npx playwright test --grep "Stats scope|Stats Page|Drill-down consistency|Filters in the address"`, `npx playwright test tests/a11y.spec.ts --grep "stats"`
