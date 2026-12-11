## 1. Table model

- [x] 1.1 `src/components/Charts/chartTable.ts`: `ChartTable` type, `tableFromChartData`, `tableFromScatter`, `tableFromMatrix` (display via the wrapper's formatter, raw values kept)
- [x] 1.2 `tests/unit/chartTable.test.ts`: single and multi series, null values, scatter rows with names, matrix pivot, formatter used for display only
- [x] 1.3 `chartTitle.ts`: `ChartTableContext` + `useReportChartTable(table)` (layout effect, cleared on unmount, no-op without a provider)

## 2. Wrappers

- [x] 2.1 Bar, Line, HorizontalBar, Doughnut, PolarArea, Radar: report `tableFromChartData` with `drill`/`isDrillable` read through `useLatest`
- [x] 2.2 Scatter (`tableFromScatter`) and Matrix (`tableFromMatrix`, not drillable)

## 3. ChartBlock

- [x] 3.1 "Show data" toggle (`aria-expanded`, `aria-controls`), table with caption, drillable row buttons, scroll container (`tabIndex=0`), `.chart-data-table` styles in `index.css`
- [x] 3.2 "Download data as CSV" (`csvEscape.ts`, BOM, `slugify(title).csv`, delayed revoke)
- [x] 3.3 Titled PNG: header band with title and scope line; `StatsScopeLabelContext` provided by `src/pages/Stats.tsx`

## 4. Tests and docs

- [x] 4.1 `tests/app.spec.ts`: Show data on "Movies by Language" lists every bar with its count (dataset-agnostic, from `fetchMovies`); `aria-expanded` toggles; a row button drills down to the same list as the bar; "Other" row has no button; scatter table lists films; CSV download content and BOM; PNG export draws the title and the scope line (recorded `fillText`)
- [x] 4.2 `tests/a11y.spec.ts`: scan a Stats tab with a data table shown (both themes)
- [x] 4.3 CLAUDE.md (ChartBlock paragraph; Charts paragraph: wrappers report a table), README / features.txt (Stats charts), `IDEAS.md` Batch I1 P1.1 / P3.1 and Batch J P1.1 (Stats part) marked done, `BUG_BACKLOG.md` §6 row for `chartTable.ts`, CHANGELOG
- [x] 4.4 Narrowed runs (wait for the go-ahead) — done 2026-12-11 (unit 115/115, server routes 32/32, lint + type-check + build + `check:bundle` OK, e2e 181 + 15 Chromium incl. the Stats a11y scans; failures were test bugs B292 or load flakes that passed alone): `npx tsx --test tests/unit/chartTable.test.ts`, `npx eslint` on the changed files, `npm run type-check`, `npm run build && npm run check:bundle`, `npx playwright test --grep "Stats Page|Drill-down consistency|chart data"`, `npx playwright test tests/a11y.spec.ts --grep "stats"`
