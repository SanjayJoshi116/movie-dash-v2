## 1. Figures and helpers

- [x] 1.1 `src/utils/statsHelpers.ts`: `medianBy(movies, keysOf, valueOf)` → `{ median, mean, count }` per key (`null` skipped); remove `makePolar`
- [x] 1.2 `runtimeFigures.ts`: `distribution` (`countIntoBuckets` over known runtimes, coverage); drop the country/genre counts
- [x] 1.3 `overviewFigures.ts` (or a sibling): country counts (`topNWithOther`, co-productions split)
- [x] 1.4 `ratingsFigures.ts`: language averages sorted by average desc, up to 15 after `qualifyingCategories`, with codes parallel to labels
- [x] 1.5 `boxOfficeFigures.ts`: `flops` (budget ≥ $100K, loss only, largest loss first, top 20, `films`), budget/revenue points (`films`, coverage), genre medians (qualifying, mean + count)
- [x] 1.6 `peopleFigures.ts`: director × actor `pairs` (count ≥ 2, no self-pairs, top 15, director/actor parallel to labels)
- [x] 1.7 Unit tests: `medianBy` (odd/even, skew example $10M/$20M/$30M/$2B → $25M, mean $515M); distribution counts equal `bucketToRange` filter counts; flops ordering, $50K-budget loss excluded, empty when no loss; pairs (self-pair excluded, threshold, ordering); language order and codes; country co-production split

## 2. Wrappers and registrations

- [x] 2.1 `ScatterChart.tsx`: `guides` (y = ratio·x, dashed, labelled) in the inline plugin; money ticks via a `formatTick` prop (or `formatValue`) for log axes
- [x] 2.2 Delete `RadarChart.tsx`, `PolarAreaChart.tsx`; `src/main.tsx` drops `RadarController`, `PolarAreaController`, `RadialLinearScale`

## 3. Tabs

- [x] 3.1 `src/pages/Stats.tsx`: tab label "Runtime" (key `runtime`)
- [x] 3.2 `RuntimeTab`: Runtime Distribution (clickable, count > 0), the two average charts, Top 50 Longest; polar charts removed
- [x] 3.3 `OverviewTab`: "Movies by Country" bar beside "Movies by Language" (palette per bar, drill-down by country, "Other" not clickable); year line full width
- [x] 3.4 `RatingsTab`: "Average Vote by Language" horizontal bar (Films extra, coverage, click → `languages: [code]`)
- [x] 3.5 `BoxOfficeTab`: Biggest Flops (open film; empty text when none), Budget vs Revenue (log–log, guides, open film), "Median Box Office Revenue by Genre" (Mean + Films extras, genre drill-down)
- [x] 3.6 `PeopleTab`: "Frequent Director × Actor Pairs" (click → `{ directors, actors }`)

## 4. Tests and docs

- [x] 4.1 `tests/app.spec.ts`: co-production test moves to Overview's "Movies by Country"; language radar test → bar ("Japanese" before "English", no "Unknown"/0 bar, click → language filter); Stats tab-name expectations ("Runtime"); new: runtime distribution bar count = drill-down total; country bar drill-down; Biggest Flops first bar opens the largest loss and the empty text with no loss; Budget vs Revenue draws "Break-even" and "2.5× budget" (recorded canvas text) and a point opens its film; median tooltip/table shows Mean and Films; a pair bar drills down to both filters with the bar's count
- [x] 4.2 `tests/a11y.spec.ts`: `{ key: 'runtime', name: 'Runtime' }`; scans of Overview, Ratings, Box Office, People still pass (both themes)
- [x] 4.3 CLAUDE.md (Charts paragraph: radar/polar gone, `ScatterChart` guides; Stats tabs; `RUNTIME_BUCKETS` distribution), README / features.txt tab tables, `IDEAS.md` Batch I2 P1.3 (language/country), P2.1–P2.5 marked done, `BUG_BACKLOG.md` §6 (wrappers removed), CHANGELOG with the `check:bundle` sizes
- [x] 4.4 Narrowed runs (wait for the go-ahead): `npx tsx --test tests/unit/*Figures.test.ts tests/unit/statsRules.test.ts`, `npx eslint` on the changed files, `npm run type-check`, `npm run build && npm run check:bundle`, `npx playwright test --grep "Stats"`, `npx playwright test tests/a11y.spec.ts --grep "stats"` — done 2026-12-11: unit 165/165 (15 files), lint + type-check clean, check:bundle OK (landing 333/400 kB, Stats 53.3/60), e2e 182/183 then the WebKit smoke passed alone after `test.slow()` (it had passed every step but hit the 30 s timeout beside Chromium)
