## Why

Two leftovers in the Batch K utilities make the code harder to read than it needs to be
(IDEAS.md Batch K P2.1, P2.2, trimmed in the 2026-12-11 review):
- Bucket logic is split across two files: the `Bucket` type and its functions (`bucketIndexOf`,
  `countIntoBuckets`, `bucketToRange`) live in `statsHelpers.ts`, the bucket definitions in
  `chartBuckets.ts`, which imports its type back from `statsHelpers.ts`. And the pure aggregation
  helpers import the chart palette at runtime only for two Chart.js data builders (`bars`,
  `makeDoughnut`).
- `getCardStyle(_isDark?)` no longer branches on its argument, yet 7 call sites still pass `isDark`,
  and CLAUDE.md documents the parameter as "kept only for call-site compatibility".

## What Changes

- `Bucket`, `bucketIndexOf`, `countIntoBuckets` and `bucketToRange` move into
  `src/utils/chartBuckets.ts`, beside the bucket definitions.
- `bars` and `makeDoughnut` (with `chart-palette-validated`'s neutral "Other") move into a new
  `src/utils/chartData.ts`; `statsHelpers.ts` no longer imports `chartTheme.ts`.
- Callers import from the new homes directly (about 12 files, tests included). No re-exports, so
  each name has one import path.
- `getCardStyle()` loses its parameter; the 7 arguments go, and an `isDark` that was read only to
  pass there is removed with it.
- No behaviour change (`skip_specs`).

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

(none — pure refactor)

## Impact

- Code: `src/utils/statsHelpers.ts`, `src/utils/chartBuckets.ts`, new `src/utils/chartData.ts`,
  `src/utils/chartTheme.ts`; imports in the Stats tabs, `Dashboard.tsx`, `dashboardData.ts`,
  `ratingsFigures.ts`, `runtimeFigures.ts`; `getCardStyle` callers (`MovieCardGrid`, `ChartBlock`,
  `OverviewTab`, `Dashboard`, `Stats`).
- Tests: imports in `tests/app.spec.ts`, `tests/smoke.mobile.spec.ts` and the unit tests; the
  bucket tests may move to a `chartBuckets.test.ts`.
- Docs: CLAUDE.md (where `Bucket`/`bucketToRange`/`makeDoughnut` live; the `getCardStyle` note),
  `IDEAS.md` Batch K P2.1/P2.2, CHANGELOG.
- Order: last of the three Batch K changes (after `stats-aggregation-safe-keys` and
  `chart-palette-validated`, which edit the same functions).
