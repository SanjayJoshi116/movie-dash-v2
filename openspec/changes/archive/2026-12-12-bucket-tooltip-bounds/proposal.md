## Why

Bucketed bars are labelled "4–6" or "90–120 min", but each bucket is half-open: "4–6" means 4.0 up to but not including 6.0, and a 6.0 film counts in the next bar. The drill-down chip shows the real bounds (4–5.999). The bar, its tooltip and its data-table row don't, so the chart and the filtered list seem to disagree at the edges (IDEAS.md Batch N P3.1).

## What Changes

- Every bucketed chart says what each bucket includes, in a tooltip line and a data-table column, while keeping its short axis labels:
  - vote "4.0 to under 6.0";
  - the last vote bucket "9.0 to 10.0" (the Dashboard's "8–10": "8.0 to 10.0");
  - runtime "90 to under 120 min";
  - the first runtime bucket "under 60 min";
  - the last runtime bucket "180 min and over".

  The charts are the Dashboard rating chart, Ratings "Vote Average Distribution", Runtime "Runtime Distribution" and Runtime "Avg Vote by Runtime Length".
- One pure function builds that text from the shared bucket definition, `bucketRangeText(bucket, unit)` in `chartBuckets.ts`, so it can't drift from the counting or the drill-down.
- Chart extras (the shared tooltip-line and table-column mechanism) gain text values, so a column can hold words. The table shows them, and the chart CSV writes them as text cells under the formula guard, like labels.

## Capabilities

### New Capabilities
(none)

### Modified Capabilities
- `analytics-drilldown`: adds a requirement that bucketed charts state each bucket's real bounds in the tooltip and the data table.

## Impact

- `src/utils/chartBuckets.ts` (text builder), `src/components/Charts/chartTable.ts` (text extras: tooltip line, table display, CSV), the bar wrappers that read extras (`BarChart`, `HorizontalBarChart`; only type or plumbing changes, if any), `src/pages/Dashboard.tsx`, `src/components/StatsTabs/RatingsTab.tsx`, `src/components/StatsTabs/RuntimeTab.tsx`.
- Tests: `tests/unit/chartBuckets` cases (in `filterMovies.test.ts` or a new `chartBuckets.test.ts`), `tests/unit/chartTable.test.ts` (text extra in tooltip, table and CSV), one e2e tooltip/data-table check.
- No change to counts, drill-downs or axis labels.
