## Context

`ChartBlock` (45 uses across the six tabs) renders a title, a PNG button that finds the inner
`<canvas>` and composites it onto `--export-bg`, and provides `ChartTitleContext`, which every wrapper
reads through `useChartA11yProps()`. Wrappers take Chart.js `ChartData` (Bar, Line, HorizontalBar,
Doughnut, PolarArea, Radar), scatter points with `pointLabels`/`xLabel`/`yLabel`, or matrix points
`{ x, y, v }`; clickable ones take `onElementClick`/`isClickable` (read through `useLatest`), and
HorizontalBar a `formatValue`. antd `Table` is on the landing denylist and off the Stats route, and
`src/` allows no `@media`. See proposal.md for why.

## Goals / Non-Goals

**Goals:**
- One place (`ChartBlock`) renders tables, CSVs and titled PNGs for every Stats chart; tabs change
  nothing.
- The table is the keyboard route to drill-downs on Stats.

**Non-Goals:**
- Dashboard `MiniChartCard` (it has its own card; could adopt the context later).
- SVG export, "Copy image" (dropped on review).
- Sorting or paging the table (the scatter's ~2k rows render only while shown).

## Decisions

**1. Wrappers report a table, ChartBlock renders it.** A `ChartTableContext` (beside
`ChartTitleContext` in `chartTitle.ts`) carries a setter from `ChartBlock`. Each wrapper calls
`useReportChartTable(table)` with a memoized `ChartTable = { columns: string[]; rows: { label: string;
values: (number | null)[]; display: string[] }[]; drill?: (rowIndex) => void; isDrillable?: (rowIndex)
=> boolean }`, set in a layout effect (cleared on unmount). Outside a `ChartBlock` (Dashboard) the
setter is absent and nothing happens. Alternative: a `data` prop on `ChartBlock` per call site, 45
edits and two sources of truth.

**2. Pure builders.** `src/components/Charts/chartTable.ts`: `tableFromChartData(data, format)`
(labels × datasets), `tableFromScatter(data, pointLabels, xLabel, yLabel)`, `tableFromMatrix(points,
xLabels, yLabels)` (rows = y, columns = x). `display` uses the wrapper's formatter (`formatValue` or
`formatNumber`), `values` keep raw numbers for the CSV. Unit-tested without React.

**3. Drill from the table.** For labels × datasets charts, row i is chart index i, so `drill = (i) =>
latest.onElementClick?.(i)` and `isDrillable = latest.isClickable ?? (() => true)`, read at call time
(`useLatest`), so the memo deps stay as today. Row labels render as `<button className=
"movie-name-button">`-style buttons only where drillable. Matrix rows aren't drillable from the table
(a cell is a row × column pair); the heatmap cell click (`stats-explore-tab`) stays pointer-only.

**4. Toggle UI.** A text `Button` "Show data"/"Hide data" with `aria-expanded` and `aria-controls` →
the table's id, placed next to the PNG button; the table renders under the chart only while shown, in
a scroll container (`max-height` for long tables, `tabIndex=0`, named by the caption, so keyboard
users can scroll it). Styles: `.chart-data-table` in `index.css` from `--text-primary`/
`--text-secondary`/`--glass-border`.

**5. CSV.** Header = `columns` (first column the category name, e.g. "Language"), rows = label +
raw `values` (blank for null), each cell through `sanitizeCsvValue` + `escapeCsvField`, BOM via
`String.fromCharCode(0xfeff)`, file `${slugify(title)}.csv`, blob URL revoked after 1 s (the
`exportCsv.ts` pattern).

**6. Titled PNG.** `handleExport` draws a header band before the chart: title in the theme's
`--text-primary` (bold, 16 px × devicePixelRatio) and the scope line in `--text-secondary` (13 px),
then the canvas below; the output canvas is taller by the band. The scope line comes from a
`StatsScopeLabelContext` provided by `Stats.tsx` ("1990–1999 · 312 movies", other scope chips' text
appended once `stats-scope-in-address` lands); without a provider only the title is drawn.

## Risks / Trade-offs

- [45 cards gain two buttons each] → small text buttons in the existing header row; the a11y scans
  cover the new controls in both themes.
- [Layout effect per chart reporting a table] → one state update per data change in `ChartBlock`;
  table building is linear and memoized.
- [Canvas text in e2e] → the PNG header is checked by recording `fillText` on the export canvas, as
  chart text already is (`recordCanvasText`).
- [Drill buttons inside a table duplicate the chart's click] → both call the same `onElementClick`,
  so the "drill-down matches the count" guarantees carry over.
