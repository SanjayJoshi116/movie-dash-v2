## Context

`MatrixChart` colours a cell `withAlpha(CHART_PRIMARY, 0.1 + v/max · 0.85)` with no key, and
the shown value `v` follows the Explore heatmap mode (`stats-explore-tab`).
`HorizontalBarChart` sits in a `div` of the given `height` (default 400). Its category axis has
Chart.js's default `autoSkip: true`, which drops labels that don't fit (confirmed in
`chart.js/dist/chunks/helpers.segment.js`). `DoughnutChart`'s tooltip is Chart.js's default
(label + value). Five wrappers set legend `font.family: 'Segoe UI'`. Chart.js's default family is
`'Helvetica Neue', 'Helvetica', 'Arial', sans-serif`. `index.css` body uses the system stack
(`-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', …`), and the ConfigProvider uses
`'Segoe UI, Roboto, sans-serif'`. `themeTokens.test.ts` already checks copies of theme values
between `tokens.ts`, `index.css` and `index.html`. See proposal.md for why.

## Goals / Non-Goals

**Goals:**
- One font constant and one sequential ramp, each with a unit test guarding its copies and its
  properties.
- Bars and cells that read without hovering.

**Non-Goals:**
- A shared base-options builder (removed on review 2026-12-11: about 2 lines per wrapper).
- Pattern fills, sparklines, annotations, post-Back highlights (removed on review).
- Re-colouring category charts (palette distinctness is Batch K P1.2).

## Decisions

**1. Font.** `FONT_STACK` in `src/theme/tokens.ts`, equal to the `index.css` body stack. A
`themeTokens.test.ts` case compares the two (whitespace-normalised). `App.tsx` ConfigProvider
`token.fontFamily = FONT_STACK`. On Windows the first available font is still Segoe UI, so
nothing visible changes there. `main.tsx`: `ChartJS.defaults.font.family = FONT_STACK`, set
before any chart is created (next to the registrations). Remove every `family: 'Segoe UI'` from
the wrappers, and use `FONT_STACK` in `ChartBlock`'s PNG band. Alternative: read
`getComputedStyle(document.body).fontFamily` at runtime. Rejected: it needs the DOM before
charts, and it's untestable in Node.

**2. Sequential ramp.** `SEQUENTIAL_RAMP: Record<'dark' | 'light', readonly string[]>` in
`chartTheme.ts`, 7 solid steps of the `CHART_PRIMARY` hue (indigo), chosen with the `dataviz`
skill's validator. Light theme: near-white indigo → deep indigo. Dark theme: deep indigo just
above `--export-bg` → light indigo. `rampColor(t, isDark)` (t ∈ [0, 1]) picks
`steps[round(t · (n − 1))]`, so stepped bins stay easy to tell apart. Unit test
(`tests/unit/chartTheme.test.ts` or `statAccents`-style with `tests/unit/contrast.ts`):
relative luminance moves monotonically away from the theme background, the first step is
≥ 1.3:1 against the background, and the last step is ≥ 3:1.

**3. Heatmap cells and key.** `v === 0` → `backgroundColor: 'transparent'` with the existing
hairline border. Otherwise `rampColor((v − minNonZero) / (max − minNonZero || 1), isDark)`.
The key is a small `HeatmapKey` component under the chart in `ExploreTab`: a CSS
`linear-gradient` over the ramp's steps, with min and max labels formatted like the tooltip
(`formatCell` from `heatmap.ts`, unit "movies" or "%"), plus an "Empty: no movies" swatch.
`aria-hidden`, since the data table carries the values; the key is for sighted reading. The
top end is the highest value shown, not a fixed 100% (IDEAS open question, settled: shares
rarely approach 100%, so a fixed top would make every cell pale).

**4. In-cell values.** An inline per-chart plugin (`afterDatasetsDraw`) writes
`formatCell(v)` centred in each non-empty cell when the cell is ≥ 36 × 20 CSS px. Ink is
white or `--text-primary`, whichever has more contrast with that step (precomputed per step
with the contrast helper). Skipped below that size (phones).

**5. Horizontal bar sizing.** New prop behaviour: `height` optional. When absent,
`max(240, n · 22 + 48)` px for `n = labels.length`. `ChartBlock`'s `height` becomes optional
for horizontal bars: the tab stops passing a fixed height to the block, and the block's
container sizes to its child. `scales.y.ticks.autoSkip = false`. Ticks `callback` truncates to
28 characters + "…" (a pure `truncateLabel(label, 28)`, unit-tested, code-point safe). The tooltip
`title` callback returns the full label, and the data table already uses the full label.
Existing callers that pass `height` keep it. The tabs drop theirs where the auto height is
better (Top 50 Longest grows to ~1,150 px, an accepted long card).

**6. Doughnut share.** Tooltip `label` callback: `${label}: ${formatNumber(v)} (${pct}%)` with
`pct = round(v / total · 100)`, where total is the sum of the dataset. The data table gets a
"Share" column through `extras` (`stats-honest-averages`). If this change lands first, through
a local third column in `tableFromChartData`'s call. Either way, unit-tested in
`chartTable.test.ts`.

## Risks / Trade-offs

- [Top 50 Longest becomes a long card] → It's the point: every film is named. The data table and
  the drawer clicks (`stats-film-clicks`) make it usable. If too long, the cap can drop to 30
  later in I2's figures without touching the wrapper.
- [Ramp colours change the heatmap's look] → Intended. e2e reads values through tooltips and
  the data table, not colours.
- [`ChartJS.defaults` set in `main.tsx` but `MatrixChart` registers at import] → Defaults are
  read at chart creation, which happens after `main.tsx` ran.
- [The ConfigProvider font stack changes] → On Windows the resolved font stays Segoe UI. On
  macOS/Linux antd moves from Roboto/sans-serif to the system font, matching the page body
  it already sits in.
