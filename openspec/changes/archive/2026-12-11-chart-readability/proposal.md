## Why

Several charts are harder to read than they need to be (IDEAS.md Batch J P1.3, P2.1, P2.2, P2.3,
reviewed 2026-12-11):

- **Heatmap.** "Decade × Genre" shades cells with 10–95% opacity of one colour and has no key. An empty
  cell (10% opacity) looks like "a few", the faintest cells almost vanish on the light theme, and
  since 0.21.0 a cell can show a percentage that nobody can read from a shade.
- **Horizontal bars.** The axis keeps Chart.js's automatic label skipping and a fixed height. On "Top 50
  Longest Films" (500 px, about 9 px per bar) that drops roughly every other film name, leaving bars
  that can only be identified by hovering.
- **Doughnuts.** They answer "how many?" but not the question a part-of-whole chart exists for: "what
  share?".
- **Fonts.** Legends ask for 'Segoe UI' while ticks and tooltips fall back to Chart.js's Helvetica/Arial,
  so one chart mixes two fonts, and Segoe UI exists only on Windows.

## What Changes

- **Heatmap**: empty cells are drawn empty with a thin border, distinct from small values. Colours come
  from a solid sequential ramp per theme (near-background → strongest contrast) instead of
  transparency over the page. A key under the
  chart shows the ramp from the lowest to the highest value shown, in the current unit
  ("0 – 120 movies", "0% – 38%"). Large cells (desktop) also print their value.
- **Horizontal bar charts** grow with their number of bars (about 22 px each, unless a height is given),
  label every bar, and shorten labels longer than 28 characters with "…". The full name stays in
  the tooltip and data table.
- **Doughnut** tooltips add the share of the chart's total ("Drama: 412 (21%)"), and the data table gets a
  "Share" column.
- **Fonts**: every chart (legends, ticks, tooltips, the PNG title band) uses the app's font stack, set
  once. The app's own theme font is aligned to the same stack.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `analytics-drilldown`: "The heatmap shows shares and drills down" (empty cells, key). New:
  doughnut shares; ranked bar charts label every bar.
- `design-system`: new requirements: charts use the app's font; sequential values use one colour
  ramp.

## Impact

- `src/components/Charts/MatrixChart.tsx` (ramp colours, empty cells, in-cell values via an
  inline plugin), a new HTML `HeatmapKey` under it in `ExploreTab`; `src/utils/chartTheme.ts`
  (`SEQUENTIAL_RAMP` per theme + `rampColor(t, isDark)`, unit-tested for monotonic lightness and
  for the first step staying distinguishable from its background).
- `HorizontalBarChart.tsx` (auto height, `autoSkip: false`, label truncation); `ChartBlock`
  height follows the chart when not given.
- `DoughnutChart.tsx` (share tooltip; "Share" column through the `extras` mechanism from
  `stats-honest-averages`, or a local column if this lands first).
- `src/theme/tokens.ts` `FONT_STACK` (= `index.css` body stack, checked by
  `themeTokens.test.ts`), `App.tsx` ConfigProvider `fontFamily`, `main.tsx`
  `ChartJS.defaults.font.family`; the per-wrapper `'Segoe UI'` removed; `ChartBlock` PNG band.
- Order: after the Batch I2 changes (they touch the same wrappers and add the long-label charts
  this sizes) and after `chart-test-registry` (its tests use `clickChartElement`).
