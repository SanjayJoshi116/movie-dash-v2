## 1. Figures

- [x] 1.1 `runtimeFigures.ts`, `boxOfficeFigures.ts`, `ratingsFigures.ts`: film-list figures carry `films: Movie[]` parallel to `labels`/points; `ratingsFigures` returns `voteFloor` (`MIN_VOTES_FOR_RATING` when the pool cutoff applies, else `null`) and the coverage note "Shaded: fewer than 50 votes" with it
- [x] 1.2 Unit tests: `films[i]` is the film behind `labels[i]` (incl. two same-named films), `voteFloor` null vs 50 at the pool threshold

## 2. Scatter wrapper

- [x] 2.1 `src/main.tsx`: register `LogarithmicScale`
- [x] 2.2 `src/components/Charts/ScatterChart.tsx`: `ClickProps` via `useClickHandlers` (+ `useReportChartTable` click, so data rows open the film); `xScale`/`yScale` (`'linear' | 'logarithmic'`, powers-of-ten ticks via `formatNumber`); `xBand` drawn by an inline per-chart plugin in theme ink (design 3–4)

## 3. Tabs

- [x] 3.1 `RuntimeTab`: Top 50 Longest → `openMovie(films[i])`
- [x] 3.2 `BoxOfficeTab`: Top 20 Gross / Budget / Profit / ROI → `openMovie(films[i])`; genre revenue click via `drillableLabelAt`
- [x] 3.3 `RatingsTab`: scatter `xScale="logarithmic"`, `xBand` from `voteFloor` ("Fewer than 50 votes"), click → `openMovie(points.films[i])`; genre vote click via `drillableLabelAt`
- [x] 3.4 `PeopleTab`: Top 15 Actors and Highest Rated Actors → `drillDown({ actors })`; company doughnut → `drillDown({ companies })` with `isClickable` (no "Other")

## 4. Tests and docs

- [x] 4.1 `tests/app.spec.ts` (mocked rows): first bar of Top 50 Longest opens the drawer for the longest film; a Top 20 Gross bar opens its film when two films share the name; a scatter point opens its film (`findPointer`); the Top 50 Longest data-table row button opens the drawer by keyboard; actor bar → Movies filtered by actor with the bar's count; company segment → company filter within a year scope; "Other" company segment shows no pointer; scatter tick labels include "1", "10", "100" (recorded canvas text) and the band label shows only with 10+ films of 50+ votes; update the existing scatter data-table test if its columns change
- [x] 4.2 `tests/a11y.spec.ts`: Stats Ratings scan with the band (both themes); drawer opened from a chart once
- [x] 4.3 CLAUDE.md (Charts paragraph: `ScatterChart` click/log/band, `LogarithmicScale` registered; drill-down list), README / features.txt, `IDEAS.md` Batch I2 P1.3 (all but language/country) and P1.4 marked done, CHANGELOG
- [x] 4.4 Narrowed runs (wait for the go-ahead): `npx tsx --test tests/unit/runtimeFigures.test.ts tests/unit/boxOfficeFigures.test.ts tests/unit/ratingsFigures.test.ts tests/unit/chartTable.test.ts`, `npx eslint` on the changed files, `npm run type-check`, `npm run build && npm run check:bundle`, `npx playwright test --grep "Stats"`, `npx playwright test tests/a11y.spec.ts --grep "stats"` — done 2026-12-11: unit 165/165 (15 files), lint + type-check clean, check:bundle OK (landing 333/400 kB, Stats 53.3/60), e2e 182/183 then the WebKit smoke passed alone after `test.slow()` (it had passed every step but hit the 30 s timeout beside Chromium)
