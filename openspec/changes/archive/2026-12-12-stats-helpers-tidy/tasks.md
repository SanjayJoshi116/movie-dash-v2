## 1. Buckets

- [x] 1.1 Move `Bucket`, `bucketIndexOf`, `countIntoBuckets`, `bucketToRange` (with their comments) from `src/utils/statsHelpers.ts` into `src/utils/chartBuckets.ts`; drop `chartBuckets.ts`'s type import from `statsHelpers`
- [x] 1.2 Update imports: `RatingsTab.tsx`, `RuntimeTab.tsx`, `Dashboard.tsx`, `dashboardData.ts`, `ratingsFigures.ts`, `runtimeFigures.ts`, `tests/app.spec.ts`, `tests/smoke.mobile.spec.ts`, `tests/unit/filterMovies.test.ts`, `tests/unit/runtimeFigures.test.ts`, `tests/unit/statsHelpers.test.ts` (bucket tests may move to a new `tests/unit/chartBuckets.test.ts`)

## 2. Chart data

- [x] 2.1 New `src/utils/chartData.ts` with `bars` and `makeDoughnut` (as left by `chart-palette-validated`); `statsHelpers.ts` no longer imports `chartTheme.ts` or `chart.js` types it no longer needs
- [x] 2.2 Update imports: `BoxOfficeTab.tsx`, `PeopleTab.tsx`, `RatingsTab.tsx`, `RuntimeTab.tsx`, `Dashboard.tsx`, and the tests that import them

## 3. getCardStyle

- [x] 3.1 `src/utils/chartTheme.ts`: `getCardStyle()` without a parameter; remove the argument at the 7 call sites (`MovieCardGrid`, `ChartBlock`, `OverviewTab`, `Dashboard` ×3, `Stats`), and any `isDark` left unused by that (a removed prop updates its callers)

## 4. Records

- [x] 4.1 CLAUDE.md: where `Bucket`/`bucketToRange`/`countIntoBuckets` live (Bucket ↔ filter paragraph), `chartData.ts`, the `getCardStyle` sentence; `IDEAS.md` Batch K P2.1/P2.2 ✅ Done (`stats-helpers-tidy`); CHANGELOG

## 5. Verify

- [x] 5.1 Narrowed runs (wait for the go-ahead): `npm run type-check`, `npx eslint` on the changed files, `npx tsx --test` on the changed unit test files, `npm run build && npm run check:bundle` (landing size unchanged or smaller); e2e only for files whose imports changed: `npx playwright test --grep "Dashboard chart data|Stats chart data"` — done 2026-12-12: landing 333.08 kB gzip, unchanged
