## 1. Bucket text

- [x] 1.1 `src/utils/chartBuckets.ts`: `bucketRangeText(bucket, unit)` (the last bucket is the open one, `maxExclusive: Infinity`) (vote: one decimal, "a to under b", last "a to 10.0"; runtime: "under b min" from 0, "a to under b min", last "a min and over")
- [x] 1.2 Unit tests over `RATING_BUCKETS`, `VOTE_BUCKETS`, `RUNTIME_BUCKETS` (new `tests/unit/chartBuckets.test.ts`), incl. a check that each text's bounds equal `bucketToRange`'s inclusive range plus one step

## 2. Text extras

- [x] 2.1 `src/components/Charts/chartTable.ts`: `ChartExtra.values` and table row values accept strings; tooltip line, table display and CSV handle them (CSV: formula-guarded text cell); `bucketsExtra(buckets, unit)` beside `filmsExtra`
- [x] 2.2 `tests/unit/chartTable.test.ts`: a text extra in `extraTooltipLines`, `tableFromChartData` display and `chartTableToCsv` (incl. a value starting with `=` guarded)
- [x] 2.3 Wrappers (`BarChart`, `HorizontalBarChart`): type-check; fix only what the widened type needs

## 3. Charts

- [x] 3.1 `src/pages/Dashboard.tsx` rating chart, `RatingsTab` Vote Average Distribution, `RuntimeTab` Runtime Distribution and Avg Vote by Runtime Length: pass `bucketsExtra(...)` (with the existing `filmsExtra` where present)

## 4. Records

- [x] 4.1 CLAUDE.md (bucket paragraph: the text builder; chart data paragraph: text extras), CHANGELOG, features.txt, IDEAS.md Batch N P3.1 ✅ Done
- [x] 4.2 Tag the scenarios: "Rating bucket tooltip" and "Last buckets" in the unit/e2e test that checks them (e2e: open "Show data" on Ratings' Vote Average Distribution and read the Includes column; tooltip via `recordCanvasText`), "Bounds agree with the drill-down" in the existing runtime drill-down e2e test plus a table-text assertion

## 5. Verify

- [x] 5.1 Narrowed runs (wait for the go-ahead): `npx tsx --test tests/unit/chartBuckets.test.ts tests/unit/chartTable.test.ts`, eslint on the changed files, `npm run type-check`, `npm run check:spec-tests`, `npx playwright test --project=chromium tests/charts.spec.ts tests/stats.spec.ts tests/dashboard.spec.ts --grep "data|bucket|Runtime|Rating"`
