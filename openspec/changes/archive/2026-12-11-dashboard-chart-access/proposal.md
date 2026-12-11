## Why

The Dashboard's three charts (release trend, genre breakdown, rating distribution) drill down only
on a canvas click. Stats solved this with a "Show data" table whose rows are buttons
(`stats-chart-data`), but the Dashboard's `MiniChartCard` doesn't collect the figures, so keyboard
and screen-reader users get nothing. On touch screens, every drill-down chart misbehaves. Chart.js
listens to both `touchstart` (which shows the tooltip) and `click` (which drills down), so one tap
does both: a phone user is sent to the Movies page without ever reading the value. Nothing says
the charts can be clicked, either; the pointer cursor is the only hint (IDEAS.md Batch J P1.1, P1.2,
decided 2026-12-11: reuse the data table; two taps on touch).

## What Changes

- Each Dashboard chart card gets a "Show data" toggle that shows the chart's figures as a
  captioned table. Rows that are drill-down targets carry a button doing exactly what clicking the
  element does. "Other", empty years and empty buckets are plain. The Dashboard has no CSV or
  PNG download; those stay on Stats.
- On touch input, a drill-down needs two taps on the same element. The first shows its tooltip, the
  second drills down, and a tap elsewhere cancels. Mouse, pen and keyboard (table rows) are
  unchanged. This applies to every drill-down chart on Dashboard and Stats.
- Every chart that drills down shows a one-line hint under its title: "Click a bar to see those
  movies" with a mouse, "Tap a bar twice to see those movies" on touch. The noun matches the
  chart: bar, point, segment, cell.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `accessible-ui`: new requirement: Dashboard charts can be read as a table.
- `analytics-drilldown`: new requirements: touch drill-downs take two taps; drill-down charts say
  how to drill down.

## Impact

- `src/components/StatsTabs/ChartBlock.tsx`: the table part (toggle, `<table>`, row buttons)
  moves into a shared `src/components/Charts/ChartDataTable.tsx`. `ChartBlock` keeps the CSV and
  PNG buttons.
- `src/pages/Dashboard.tsx` `MiniChartCard`: provides `ChartTableContext` and renders the toggle
  and table.
- `src/components/Charts/chartHelpers.ts` `clickHandlers`: two-tap logic, plus a module-level
  record of the last `pointerdown` type. The `ClickProps` contract is unchanged.
- The hint: `ChartBlock` and `MiniChartCard` read whether the chart reported a click (the
  `ChartTableSource` already knows), and the noun comes from a `clickNoun` the wrapper reports.
- Bundle: the table component moves onto the landing route (expected ~1 kB gzip). Re-run
  `check:bundle`.
- Tests: Dashboard table + keyboard drill-down (Chromium), a two-tap drill-down on the
  `webkit-mobile` smoke project, the a11y scan of the Dashboard with a table open.
- Order: after `chart-test-registry`. It is independent of the Batch I2 changes but touches
  `ChartBlock.tsx` like `stats-honest-averages`, so rebase whichever lands second.
