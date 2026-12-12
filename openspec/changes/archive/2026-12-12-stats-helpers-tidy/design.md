## Context

```
 today                                         after
 statsHelpers.ts ── imports CHART_PALETTE      statsHelpers.ts   aggregation, drill labels, votes,
   aggregation · drill labels · votes ·                          coverage/figures, money (pure)
   coverage/figures · money                    chartBuckets.ts   Bucket + functions + definitions
   Bucket + bucket functions ◀─┐ type import   chartData.ts      bars · makeDoughnut (→ chartTheme)
   bars · makeDoughnut         │
 chartBuckets.ts ──────────────┘ definitions
```

`chartBuckets.ts` is imported by e2e (`tests/app.spec.ts`, `tests/smoke.mobile.spec.ts`) and unit
tests in Node, so it must stay free of browser-only imports. The bucket functions are pure, so
moving them keeps that true.

## Goals / Non-Goals

**Goals:** one home per concern named in the proposal; no runtime import of the palette from the
pure helpers; `getCardStyle()` without a dead parameter.

**Non-Goals:** the full five-file split (dropped on review: churn without behaviour gain); renaming
any exported function; moving `formatRevenue`/vote constants; `SPACING`/`FONT_SIZE` enforcement.

## Decisions

- **Direct imports, no re-exports.** Re-exporting `bars`/`makeDoughnut` from `statsHelpers.ts` would
  keep its runtime import of `chartTheme.ts`, which is the thing being removed, and two import paths
  per name invite drift. ~12 files is a mechanical edit the type checker verifies.
- **`chartData.ts` is a new file, not `chartTheme.ts`.** `chartTheme.ts` holds tokens (colours,
  ink, ramp, spacing); data builders that shape `ChartData` for a dataset are a different job and
  would pull `Movie`-agnostic but data-shaped code into the token file that the shell also imports.
- **`getCardStyle()` callers:** drop the argument; where a component then has an unused `isDark`
  (from `useTheme()` or a prop), remove that too only if nothing else reads it. A prop removal
  updates its callers in the same edit (lint's unused-vars and the type checker find them).

## Risks / Trade-offs

- [Merge conflicts with the other two Batch K changes] → this change goes last, after both are
  archived.
- [A test imports a moved name from the old path] → `npm run type-check` (covers `tests/` through
  `tsconfig.node.json`) fails until fixed.
