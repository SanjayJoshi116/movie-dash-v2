## Context

After `stats-honest-averages` and `stats-film-clicks`: each tab renders from a pure figure module;
`ChartBlock` shows coverage; bar/line wrappers take `extras`; `ScatterChart` has click props,
log axes and an inline plugin drawing `xBand`; film elements open the Stats drawer. Today
`RuntimeTab` holds two `PolarAreaChart`s (country, genre; built with `makePolar`) and
`RatingsTab` a `RadarChart` (language). Nothing else uses those wrappers, and `main.tsx`
registers `RadarController`, `PolarAreaController` and `RadialLinearScale` only for them.
`RUNTIME_BUCKETS` is in `chartBuckets.ts`, and `bucketToRange(bucket, 1, runtimeMax)` is
already the runtime drill-down. `OverviewTab` has "Movies by Language" (`topNWithOther` + palette
per bar, clickable but "Other") and the year line. See proposal.md for why.

## Goals / Non-Goals

**Goals:**
- Each new figure is a pure function in the tab's figure module, unit-tested on the count ↔
  drill-down agreement.
- Six tabs, each with one topic. No chart type stays registered without a user.

**Non-Goals:**
- Inflation-adjusted money, a junk-value filter, "lead roles only", a career view, rolling
  averages, quadrants and small multiples (all removed on review 2026-12-11).
- Actor × actor pairs (IDEAS P2.5 keeps them only if director pairs prove interesting).
- A pair metric in the Top 10 Explorer (settled: a chart, so it can drill down like the rest).

## Decisions

**1. Layout.**
```
 Overview   cards · Movies by Language | Movies by Country · Movies Released per Year (full)
 People     Top 15 Actors | Top 15 Directors · Highest Rated Directors | Actors
            Movies by Production Company | Frequent Director × Actor Pairs
 Ratings    Vote Distribution | Average Vote by Language · Avg by Year (full) · Avg by Genre (full)
            Vote Count vs Vote Average (full)
 Runtime    Runtime Distribution | Avg Vote by Runtime Length · Avg Runtime by Decade | (—)
            Top 50 Longest Films (full)
 Box Office Gross | Budget · Profit | ROI · Biggest Flops | Budget vs Revenue
            Median Box Office Revenue by Genre (full)
```
The tab label becomes `⏱ Runtime` (key `runtime`). The tab bar has no anchor links to break.

**2. Country bar on Overview.** `overviewFigures` (or a sibling `countryCounts`) reuses
`topNWithOther(groupByField(movies, 'Production Country'))`. It renders with `BarChart`, using
the palette per bar like the language chart, so "Category charts use distinct colours" holds
unchanged. Click: `drillDown({ countries: [name] })`, `isClickable` = `drillableLabelAt`.

**3. Language bar.** `HorizontalBarChart`, sorted by average desc, up to 15 languages after
`qualifyingCategories` (radar's top-8-by-count cap gone: bars don't crowd like spokes), single
colour, "Films" extra, labels via `getLanguageName`. The click maps the index back to the
*code* (`languages: [code]`), as Overview's language bar does with `languageCodes`.

**4. Runtime distribution.** `runtimeFigures.distribution` =
`countIntoBuckets(known runtimes, RUNTIME_BUCKETS)`. `BarChart`, `isClickable` = count > 0,
click → `drillDown({ runtimeRange: bucketToRange(bucket, 1, runtimeMax) })`. This is the same
pair the "Avg Vote by Runtime Length" chart uses, so counts equal drill-down totals (unit test +
e2e).

**5. Flops.** `boxOfficeFigures.flops`: movies with revenue and budget known, budget ≥
`MIN_BUDGET_FOR_ROI`, `revenue − budget < 0`, sorted by profit ascending, top 20, `films`
parallel. Bars in `CHART_NEGATIVE`, `formatRevenue` (negatives as `-$X`). With none, the card
shows a secondary text "No movie in scope lost money" instead of the chart. ChartBlock's
buttons then don't render, because no chart reports.

**6. Budget vs revenue.** `ScatterChart` with `xScale`/`yScale` `'logarithmic'`, x = budget,
y = revenue, `formatValue`-style money ticks (`formatRevenue`). The inline plugin from
`stats-film-clicks` gains `guides?: { ratio: number; label: string }[]`. Each is drawn as the line
through `(xMin, ratio·xMin)`–`(xMax, ratio·xMax)` in pixel space (straight on log–log), dashed,
`chartInk().tick`, with its label near the right end: "Break-even" (1) and "2.5× budget" (2.5).
The coverage note names them for the data table / screen readers. Points open the film.

**7. Median.** `medianBy(movies, keysOf, valueOf)` in `statsHelpers.ts` → `{ median, mean,
count }` per key (`null` skipped like `averagesBy`; even count → mean of the two middle values).
`qualifyingCategories` applies (5 films). Bars = median, extras = Mean (`formatRevenue`) and
Films. Alternative: bar = median + dot = mean (a second dataset of points). Rejected: a mixed
chart type needs `PointElement` styling on a bar chart, and the table already carries the mean.

**8. Director × actor pairs.** `peopleFigures.pairs`: for each film with a director, for each
distinct actor name ≠ the director, count `director × actor`; keep count ≥ 2, top 15 (ties keep
first-seen order). Label `"Director × Actor"`. Click → `drillDown({ directors: [d], actors: [a] })`.
Under a Stats scope that already filters directors or actors, `mergeDrilldown` decides, and
may show the inexpressible alert, as for any drill-down. Real data: 772 pairs with 2+ films.

**9. Removals.** Delete `RadarChart.tsx`, `PolarAreaChart.tsx`, `makePolar` and its unit tests,
and unregister `RadarController`, `PolarAreaController`, `RadialLinearScale` in `main.tsx`.
`ArcElement` stays (doughnut), and so does `Filler` (the year line uses `fill`). Run `check:bundle`
and note the new sizes in the changelog. `REQUIRED_CHUNKS` is unaffected.

## Risks / Trade-offs

- [Users lose the genre polar on Runtime] → Explore's genre bar (top 20, clickable) and the
  Dashboard doughnut remain. Noted as BREAKING (UI).
- [The pairs chart's labels are long ("Rohit Shetty × Ajay Devgn")] → The horizontal bar labels
  have 11 px ticks, like the actor chart, and the data table gives full text.
- [Log–log scatter with tiny values] → Rows below $1 don't exist (revenue/budget ≤ 0 = unknown).
  The 3 suspect rows the review found stay visible as outliers, which is what the chart is for.
- [More charts on Box Office (7)] → Gross/Budget/Profit/ROI are half-width pairs. Flops and the
  scatter share a row.
