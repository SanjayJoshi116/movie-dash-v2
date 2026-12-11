## Context

`ChartBlock` (Stats) receives a `ChartTableSource` from the wrapper inside through
`ChartTableContext` and renders the toggle, the captioned table and the row buttons
(`drill`/`isDrillable` come from the wrapper's click props via `useReportChartTable`).
`MiniChartCard` (Dashboard) provides only `ChartTitleContext`. `clickHandlers(latest)` in
`chartHelpers.ts` builds `onClick`/`onHover` for every clickable wrapper. Chart.js's default
`events` are `mousemove, mouseout, click, touchstart, touchmove`: on a tap, `touchstart` makes
the element active (tooltip), then the synthesized `click` runs `onClick`. The `webkit-mobile`
Playwright project (iPhone 13, `hasTouch`) generates real touch → pointer events on `tap()`.
See proposal.md for why.

## Goals / Non-Goals

**Goals:**
- One table component for Stats and Dashboard. One click/tap rule in `clickHandlers`, so every
  wrapper gets two-tap behaviour without per-chart code.

**Non-Goals:**
- Arrow-key navigation on the canvas (decided 2026-12-11: the table is the keyboard route).
- CSV/PNG on the Dashboard (keeps the landing bundle and the card small).
- Showing the hint only once per page (IDEAS open question, settled: on every chart; it is one
  short line and each chart may be reached on its own).

## Decisions

**1. `ChartDataTable`.** It moves from `ChartBlock` into `src/components/Charts/ChartDataTable.tsx`:
`{ title, source, compact? }` renders the toggle button (`aria-expanded`/`aria-controls`), the
scroll region and the table. `ChartBlock` keeps its header buttons (CSV, PNG) and renders
`<ChartDataTable>` below the chart. `MiniChartCard` holds `const [source, setSource] =
useState<ChartTableSource | null>(null)`, provides `ChartTableContext`, and renders
`<ChartDataTable compact>` (smaller toggle, table max-height ~240 px). Its card height grows
while the table is open, which is fine: the row uses `align` top and the cards aren't
fixed-height siblings. Alternative: a modal. Rejected: it hides the chart the table describes.

**2. Touch detection.** In `chartHelpers.ts`, one module-level listener installed lazily on
first use: `window.addEventListener('pointerdown', e => { lastPointerType = e.pointerType },
{ capture: true, passive: true })`. `pointerdown` always precedes the `click` of the same
tap, in both WebKit and Chromium. Reading `evt.native.pointerType` was rejected: Chart.js passes
the `click` event, and WebKit doesn't reliably expose it as a `PointerEvent`.

**3. Two-tap rule in `clickHandlers`.** A per-handler closure keeps `armed: number | null`.
`onClick`: compute `index` as today (it respects `isClickable`). If `lastPointerType !==
'touch'`, act at once (today's behaviour) and clear `armed`. If touch: when `index === null`,
clear `armed`; when `index !== armed`, set `armed = index` and return (Chart.js's `touchstart`
already shows the tooltip); when `index === armed`, act and clear. `NOT_CLICKABLE` is unchanged.
Charts whose action opens a film (the `stats-film-clicks` scatter and film bars) get the same
rule for free.

**4. Hint.** `useReportChartTable` also reports `clickNoun` ('bar' | 'point' | 'segment' |
'cell') and `clickAction` ('drill' | 'film'). Wrappers pass their noun: Bar/HorizontalBar →
'bar', Line/Scatter → 'point', Doughnut/PolarArea → 'segment', Matrix → 'cell'. The action
defaults to 'drill'; the film charts pass 'film'. The card renders the hint when the source is
clickable. Wording comes from a pure `chartHint(noun, action, coarse)` (unit-tested). `coarse`
comes from a small `usePrimaryPointerCoarse()` hook: `useSyncExternalStore` over
`matchMedia('(pointer: coarse)')`, the `useReducedMotion` pattern. It runs in JS, so the
no-`@media`-in-CSS rule is untouched. The hint is `Typography.Text type="secondary"` at
`FONT_SIZE.label`.

**5. Landing bundle.** `ChartDataTable` + `chartHint` + the hook join the Dashboard's static
closure. `chartTable.ts` is already there (the wrappers import it). The CSV helper
(`downloadCsvText`) stays only in `ChartBlock` (Stats route). Re-run `check:bundle`; the
landing budget is 400 kB against ~331 kB used.

## Risks / Trade-offs

- [A tablet with mouse and touch] → The decision uses the actual last pointer, so a mouse click
  on a touch laptop acts at once. The hint uses the *primary* pointer and may say "Click" there,
  which is still true for the mouse.
- [`armed` survives a data update] → An index can point to a different element after a scope
  change. Reset `armed` when `latest.current` changes identity (data or handler), or simply on
  any `onHover` with no element. The design uses the latter, and a test covers a scope change
  between taps.
- [Existing Chromium e2e clicks] → Playwright mouse clicks report `pointerType: 'mouse'`, so
  every existing drill-down test is unaffected.
- [Dashboard a11y scan] → Add a scan with a table open, in both themes. `.chart-data-table`
  styles already pass on Stats.
