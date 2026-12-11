## Context

After `stats-honest-averages`, each tab renders from a pure figure module. Stats provides
`useOpenMovie()` (`StatsTabs/statsMovie.ts`, the lazy drawer host from `stats-explore-tab`).
Bar, horizontal-bar and doughnut wrappers take `onElementClick`/`isClickable` through
`useClickHandlers`, and `useReportChartTable` turns the same click into data-table row buttons
(the row label is the button text). `ScatterChart` has no click props, a linear x-axis, and a
`pointLabels` array parallel to its one dataset. `main.tsx` registers `CategoryScale`,
`LinearScale`, `RadialLinearScale`, with no `LogarithmicScale`. Chart.js plugins beyond the
registered ones are not installed (no annotation plugin). See proposal.md for why.

## Goals / Non-Goals

**Goals:**
- Every film element opens the right film, by object, not by name.
- The scatter's band is a reusable option, because `stats-tabs-regroup`'s budget vs revenue
  scatter needs reference lines next to it.

**Non-Goals:**
- Language and country clicks (those charts become bars in `stats-tabs-regroup`).
- Clicks on the Dashboard mini charts (Batch J P1.1, separate).
- Opening the film for Overview's longest/shortest cards (already done by `stats-overview-honest`).

## Decisions

**1. Films travel with the figures.** The film-list figures (`top50Longest`, `topGross`,
`topBudget`, `topProfit`, `topRoi`, scatter `points`) carry `films: Movie[]` parallel to
`labels`. The tab's handler is `(i) => openMovie(figures.films[i])`. A name lookup is not an
option because names repeat. `isClickable` is omitted, since every bar is a film.

**2. Scatter clicks.** `ScatterChart` extends `ClickProps`. It spreads `useClickHandlers` into
its options (Chart.js gives `index` = `dataIndex` of the single dataset) and passes the click
to `useReportChartTable`, so table rows become "open film" buttons named by the film. The
default `interaction` (`nearest`, `intersect: true`) stays, so only a click on a point opens
something.

**3. Log axis.** `xScale?: 'linear' | 'logarithmic'` (default linear), same for `yScale`.
`LogarithmicScale` is registered in `main.tsx`. Points need x > 0. The figure module already
keeps only `voteCount > 0`. Ticks use `formatNumber` (1, 10, 100, 1,000…; Chart.js's log ticks
include intermediate values, filtered to powers of ten via `ticks.callback`).

**4. Band and guides as one inline plugin.** `ScatterChart` gets `xBand?: { max: number;
label: string }`. It is drawn by a per-chart inline plugin (`plugins` prop of react-chartjs-2,
so nothing global is registered) in `beforeDatasetsDraw`: a rectangle from the left of the
chart area to `scales.x.getPixelForValue(max)`, filled with `withAlpha(chartInk(isDark).tick,
0.08)`, and its label in `chartInk().tick` at the top-left. `stats-tabs-regroup` adds
`guides?: { ratio: number; label: string }[]` (lines y = ratio·x) to the same plugin. The band
label is canvas text, so the coverage line (`stats-honest-averages`) gets a note too:
"Shaded: fewer than 50 votes". That way screen readers and the data table caption have it.
Alternative: `chartjs-plugin-annotation` (~20 kB min). Rejected for two shapes.

**5. Band only while the rule applies.** `ratingsFigures` returns `voteFloor: number | null` =
`MIN_VOTES_FOR_RATING` when `ratingPool(movies).cutoffApplied`, else `null`. The band and the
note follow it.

**6. Actor and company drill-downs.** People handlers: `drillDown({ actors: [name] })` via
`drillableLabelAt(labels, i)`. Company doughnut: `drillDown({ companies: [name] })`, with
`isClickable` from `drillableLabelAt` (rejects "Other"). The Stats `DrilldownScopeProvider`
merges the scope as for every other chart. The genre-average charts switch their bare
`labels[index]` reads to `drillableLabelAt` (consistency, no behaviour change).

## Risks / Trade-offs

- [The e2e canvas helpers find clickable elements by pointer cursor] → Film bars now show a
  pointer, so tests that assumed "no pointer" on these charts are updated. `findPointer` works
  on them like on drill-down bars.
- [Log axis with a lone point at 1 vote] → Fine. The axis minimum is Chart.js's (the data's
  lowest power of ten).
- [Drawer over a scrolled-down chart] → Same as Top 10 rows: the drawer is fixed, so Back /
  close returns to the same scroll position.
- [The inline plugin redraws on every frame] → One `fillRect` + one `fillText`. Negligible.
