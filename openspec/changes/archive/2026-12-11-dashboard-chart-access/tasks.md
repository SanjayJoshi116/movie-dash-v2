## 1. Shared table

- [x] 1.1 `src/components/Charts/ChartDataTable.tsx`: toggle + scroll region + captioned table + row buttons, moved out of `ChartBlock` (with a `compact` variant)
- [x] 1.2 `src/components/StatsTabs/ChartBlock.tsx`: render `ChartDataTable`; keep CSV and PNG buttons; no behaviour change on Stats
- [x] 1.3 `src/pages/Dashboard.tsx` `MiniChartCard`: own `ChartTableContext` source state, render `<ChartDataTable compact>`

## 2. Touch and hint

- [x] 2.1 `src/components/Charts/chartHelpers.ts`: lazy module-level `pointerdown` listener (`lastPointerType`); two-tap `armed` rule in `clickHandlers` (design 3), cleared on a hover with no element
- [x] 2.2 `src/components/Charts/chartTitle.ts`: `useReportChartTable` reports `clickNoun` and `clickAction`; each wrapper passes its noun (film charts pass `'film'` once `stats-film-clicks` lands)
- [x] 2.3 `src/hooks/usePrimaryPointerCoarse.ts` (`useSyncExternalStore` over `matchMedia('(pointer: coarse)')`) and a pure `chartHint(noun, action, coarse)` (e.g. in `chartHelpers.ts`)
- [x] 2.4 `ChartBlock` and `MiniChartCard`: render the hint under the title when the reported source is clickable
- [x] 2.5 Unit tests: `chartHint` wording for every noun × action × input; `clickHandlers` with a stubbed `lastPointerType` (mouse acts at once; touch arms then acts; another element re-arms; no element clears; `isClickable` false never arms)

## 3. Tests and docs

- [x] 3.1 `tests/app.spec.ts`: Dashboard "Show data" on each card (caption, rows, `aria-expanded`); keyboard drill-down from the genre table with the right total; a zero year / empty bucket row has no button; the hint reads "Click a bar…" on "Rating Distribution"; existing Stats table tests still pass after the move
- [x] 3.2 `tests/smoke.mobile.spec.ts` (WebKit, touch): one tap on a Dashboard rating bar keeps the page and shows the tooltip (recorded canvas text or no navigation), a second tap opens Movies with the bucket's total; the hint says "Tap a bar twice…"
- [x] 3.3 `tests/a11y.spec.ts`: Dashboard scan with a data table open (both themes)
- [x] 3.4 CLAUDE.md (`ChartDataTable`, Dashboard tables, two-tap rule in `clickHandlers`, the hint), README / features.txt, `IDEAS.md` Batch J P1.1, P1.2 marked done, CHANGELOG
- [x] 3.5 Narrowed runs (wait for the go-ahead): unit tests for `chartHelpers`/`chartHint`, `npx eslint` on the changed files, `npm run type-check`, `npm run build && npm run check:bundle`, `npx playwright test --grep "Dashboard|Stats chart data"`, `npx playwright test --project=webkit-mobile`, `npx playwright test tests/a11y.spec.ts --grep "dashboard"` — done 2026-12-11: unit 165/165 (15 files), lint + type-check clean, check:bundle OK (landing 333/400 kB, Stats 53.3/60), e2e 182/183 then the WebKit smoke passed alone after `test.slow()` (it had passed every step but hit the 30 s timeout beside Chromium)
