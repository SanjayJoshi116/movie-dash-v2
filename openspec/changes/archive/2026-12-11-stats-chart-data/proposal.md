## Why

Every Stats chart is a `<canvas>`: since B228 a screen reader hears its title ("Movies by Language,
image") and nothing else, exact numbers need hovering one element at a time, and drill-downs are
mouse-only (Batch J P1.1). An exported PNG is just the canvas: saved or pasted elsewhere, nothing says
what it shows or which years it covers (IDEAS.md Batch I1 P1.1 and P3.1, reviewed 2026-12-11).

## What Changes

- Every Stats chart card gets a "Show data" toggle that reveals the chart's figures as a real table
  (caption = chart title): one row per category with one column per series; the scatter lists one
  row per film; the heatmap is a genre × decade table. Values are formatted as in the chart's
  tooltips.
- On charts that drill down, each drillable row's label is a button that performs the same
  drill-down as clicking the chart element, so drill-downs work from the keyboard.
- A "Download data as CSV" button beside the PNG button saves the same figures (raw numbers,
  formula-guarded, UTF-8 BOM).
- The PNG export draws the chart title and the Stats scope ("1990–1999 · 312 movies", plus any other
  scope filter) above the chart.
- Dashboard mini charts are unchanged (non-goal).

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `accessible-ui`: new requirement that chart figures can be read as a table and drill-downs operated
  from it.
- `analytics-drilldown`: new requirements for the chart data CSV and for the PNG export carrying its
  title and scope.

## Impact

- `src/components/StatsTabs/ChartBlock.tsx`: toggle, table, CSV button, titled PNG export.
- `src/components/Charts/*`: each wrapper reports its table through a context next to
  `ChartTitleContext` (`chartTitle.ts`), built by pure helpers in a new `src/components/Charts/chartTable.ts`
  (unit-tested), with its drill-down callbacks.
- `src/pages/Stats.tsx`: provides the scope label for exports.
- `src/index.css`: `.chart-data-table` styles from the theme variables (plain `<table>`, not antd
  `Table`, which must stay off the Stats route).
- Uses `escapeCsvField`/`sanitizeCsvValue` (`csvEscape.ts`). Independent of the other Batch I1
  changes; the scope label reads the year range only until `stats-scope-in-address` lands, then the
  whole scope.
