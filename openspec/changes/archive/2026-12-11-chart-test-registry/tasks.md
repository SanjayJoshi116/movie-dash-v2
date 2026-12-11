## 1. Registry

- [x] 1.1 `src/components/Charts/chartRegistry.ts`: `useChartRegistry(ref)` (dev-only effect, title from `ChartTitleContext`, array per title, cleanup) + `Window.__charts` type
- [x] 1.2 Every chart wrapper (`BarChart`, `HorizontalBarChart`, `LineChart`, `DoughnutChart`, `ScatterChart`, `MatrixChart`, and `PolarAreaChart`/`RadarChart` while they exist): a `ref` on the react-chartjs-2 component + `useChartRegistry(ref)`

## 2. Bundle guard

- [x] 2.1 `scripts/bundleChecks.ts`: `findForbiddenStrings(assets, needles)`; `scripts/check-bundle.ts` runs it with `['__charts']` over `dist/assets/*.js`
- [x] 2.2 `tests/unit/bundleChecks.test.ts`: reports an asset containing the needle, passes without

## 3. Test helpers

- [x] 3.1 `tests/helpers.ts`: `chartElementPoint(page, title, index, datasetIndex?)` (poll until the chart exists and the element is still for two frames; page coordinates) and `clickChartElement(page, title, index)`
- [x] 3.2 `tests/app.spec.ts`: convert one Dashboard rating-bar drill-down test to `clickChartElement`; add the cursor = click smoke test (pointer at the centre, none just outside, click drills down with the bar's count)
- [x] 3.3 CLAUDE.md (testing section: the registry, the helpers, "new chart tests use `clickChartElement`; keep the pointer helpers for the smoke test and untouched tests"), `IDEAS.md` Batch J P2.4 marked done, CHANGELOG

## 4. Verify

- [x] 4.1 Narrowed runs (wait for the go-ahead): `npx tsx --test tests/unit/bundleChecks.test.ts`, `npx eslint` on the changed files, `npm run type-check`, `npm run build && npm run check:bundle` (registry absent), `npx playwright test --grep "Dashboard"` — done 2026-12-11: unit 165/165 (15 files), lint + type-check clean, check:bundle OK (landing 333/400 kB, Stats 53.3/60), e2e 182/183 then the WebKit smoke passed alone after `test.slow()` (it had passed every step but hit the 30 s timeout beside Chromium)
