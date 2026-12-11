## 1. Tokens and pure helpers

- [x] 1.1 `src/theme/tokens.ts`: `FONT_STACK` (= `index.css` body stack); `tests/unit/themeTokens.test.ts`: the two copies match
- [x] 1.2 `src/utils/chartTheme.ts`: `SEQUENTIAL_RAMP` (dark/light, 7 steps, dataviz-validated) + `rampColor(t, isDark)`; unit test: monotonic luminance away from the background, first step ≥ 1.3:1, last ≥ 3:1 (`tests/unit/contrast.ts`)
- [x] 1.3 `truncateLabel(label, max)` (code-point safe) and the doughnut share formatter; unit tests

## 2. Fonts

- [x] 2.1 `src/main.tsx`: `ChartJS.defaults.font.family = FONT_STACK`; `App.tsx` ConfigProvider `fontFamily: FONT_STACK`
- [x] 2.2 Remove `family: 'Segoe UI'` from every wrapper; `ChartBlock` PNG band uses `FONT_STACK`

## 3. Heatmap

- [x] 3.1 `MatrixChart.tsx`: ramp colours (`v === 0` transparent with the hairline border), in-cell values plugin (≥ 36 × 20 px, ink by contrast)
- [x] 3.2 `HeatmapKey` (gradient over the ramp, min/max in the current unit, "Empty" swatch, `aria-hidden`) under the chart in `ExploreTab`

## 4. Bars and doughnuts

- [x] 4.1 `HorizontalBarChart.tsx`: auto height when none is given, `autoSkip: false`, truncating tick callback, full-label tooltip title; `ChartBlock` without a fixed height sizes to the chart; tabs drop fixed heights where the auto height fits
- [x] 4.2 `DoughnutChart.tsx`: share in the tooltip; "Share" column in the data table (`extras` or a local column)

## 5. Tests and docs

- [x] 5.1 `tests/app.spec.ts` (use `clickChartElement` from `chart-test-registry` for new clicks): Top 50 Longest draws every film label (recorded canvas text, mocked 50 rows); a 40-character name is shortened on the axis and complete in the tooltip; doughnut tooltip "Drama: N (P%)" and the Share column; heatmap: a 0 cell isn't filled (pixel at its centre equals the background), the key's labels change with the mode
- [x] 5.2 `tests/a11y.spec.ts`: Explore and People scans still pass (both themes)
- [x] 5.3 CLAUDE.md (Charts paragraph: `FONT_STACK` default, ramp, `HorizontalBarChart` auto height / no autoSkip, doughnut share, heatmap key), `IDEAS.md` Batch J P1.3, P2.1, P2.2, P2.3 marked done, CHANGELOG
- [x] 5.4 Narrowed runs (wait for the go-ahead): `npx tsx --test tests/unit/themeTokens.test.ts tests/unit/chartTable.test.ts` + the new unit files, `npx eslint` on the changed files, `npm run type-check`, `npm run build && npm run check:bundle`, `npx playwright test --grep "Stats|Dashboard"`, `npx playwright test tests/a11y.spec.ts --grep "stats|dashboard"` — done 2026-12-11: unit 165/165 (15 files), lint + type-check clean, check:bundle OK (landing 333/400 kB, Stats 53.3/60), e2e 182/183 then the WebKit smoke passed alone after `test.slow()` (it had passed every step but hit the 30 s timeout beside Chromium)
