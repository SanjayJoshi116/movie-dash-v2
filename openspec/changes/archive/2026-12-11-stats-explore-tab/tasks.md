## 1. Pure helpers

- [x] 1.1 `src/utils/topNMetrics.ts`: `TOP_N_METRICS` (7 metrics), `rankTopN(movies, key, today, n)`, formatters (design decisions 1–2)
- [x] 1.2 `tests/unit/topNMetrics.test.ts`: unknown values left out per metric; Lowest Rated uses the vote rule (low outlier excluded); Most Recent drops future dates; Oldest year fallback and undated excluded; ties keep catalogue order; formatting (7.25 → "7.3 / 10", grouping, year-only dates)
- [x] 1.3 `src/utils/heatmap.ts`: `decadeGenreMatrix`, `cellValue(mode, …)`; `tests/unit/heatmap.test.ts`: counts, decade totals include non-top genres, both shares, zero totals

## 2. Stats drawer host

- [x] 2.1 `src/components/StatsTabs/statsMovie.ts`: `StatsMovieContext` + `useOpenMovie()` (no-op without a provider)
- [x] 2.2 `src/pages/Stats.tsx`: `selectedMovie` (current catalogue copy by id), lazy `MovieDrawer` like the Dashboard (mount on first open, `ChunkErrorBoundary` + `Alert` + `retryFailedLazies`), rendered outside `DrilldownScopeProvider`

## 3. Top 10

- [x] 3.1 `src/components/TopNExplorer.tsx`: metric Select from `TOP_N_METRICS`, session metric (`movieDash_topNMetric_v1`, validated), `<ol>` with `aria-hidden` rank badges, name `<button>` → `openMovie`, detail line without stray separators, values from the formatters

## 4. Heatmap

- [x] 4.1 `src/components/Charts/MatrixChart.tsx`: `onElementClick`/`isClickable` via `useClickHandlers`, `formatValue` via `useLatest`, colour by the shown value
- [x] 4.2 `src/components/StatsTabs/ExploreTab.tsx`: use `decadeGenreMatrix`; "Heatmap values" `Segmented`; card title "Decade × Genre"; cell click → `drillDown({ genres, yearRange })`, clickable only with movies

## 5. Tests and docs

- [x] 5.1 `tests/app.spec.ts`: update "Explore tab loads with heatmap and TopN" (title), the metric dropdown test (Longest Runtime still), the Oldest test; new: a Top 10 name opens the drawer; drawer director drill-down from a scoped Stats page is unscoped; Lowest Rated and Most Voted order and formatting (mocked rows); Most Recent leaves out a future film; metric kept after leaving Stats; heatmap switch changes a tooltip (recorded canvas text); a cell drills down to genre + decade with the right count; an empty cell isn't clickable
- [x] 5.2 `tests/a11y.spec.ts`: Explore scan covers the ordered list; scan the Stats drawer once (both themes)
- [x] 5.3 CLAUDE.md (Charts paragraph: MatrixChart now clickable; TopNExplorer/`ratingPool` notes; Stats drawer host), README / features.txt (Explore tab), `IDEAS.md` Batch I1 P1.4 / P2.1 / P2.3 marked done, `BUG_BACKLOG.md` §6 rows for the new utils, CHANGELOG
- [x] 5.4 Narrowed runs (wait for the go-ahead) — done 2026-12-11 (unit 115/115, server routes 32/32, lint + type-check + build + `check:bundle` OK, e2e 181 + 15 Chromium incl. the Stats a11y scans; failures were test bugs B292 or load flakes that passed alone): `npx tsx --test tests/unit/topNMetrics.test.ts tests/unit/heatmap.test.ts`, `npx eslint` on the changed files, `npm run type-check`, `npm run build && npm run check:bundle`, `npx playwright test --grep "Stats Page|Explore|Top 10|heatmap"`, `npx playwright test tests/a11y.spec.ts --grep "stats"`
