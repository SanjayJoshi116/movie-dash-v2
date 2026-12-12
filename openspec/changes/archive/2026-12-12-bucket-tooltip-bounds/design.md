## Context

The buckets are `Bucket { label, min, maxExclusive }` in `src/utils/chartBuckets.ts`. `RATING_BUCKETS` has 5, `VOTE_BUCKETS` has 10 (the last takes 10.0), and `RUNTIME_BUCKETS` has 6 (the first starts at 0, the last is open). Chart extras (`ChartExtra` in `Charts/chartTable.ts`) are numeric: `values: (number | null)[]` with optional `format`/`tooltip`. The table rows keep raw `values` for the CSV and `display` strings. The wrappers write extra tooltip lines through `extraTooltipLines()` and read the latest extras in their table builder via `extrasOf(latest)`.

## Goals / Non-Goals

**Goals:** one source for the bucket text, a column holding words without a second extras mechanism, and a CSV that stays valid.

**Non-Goals:** changing axis labels, bucket edges, counts or drill-downs; adding the text to the Dashboard's compact table differently from Stats.

## Decisions

- **Text from the bucket:** `bucketRangeText(bucket, unit: 'vote' | 'runtime', isLast)`:
  - **vote:** one decimal, "a to under b"; the last bucket "a to 10.0".
  - **runtime:** whole minutes; `min` 0 gives "under b min", the last bucket "a min and over".
  
  The function is pure and unit-tested over all three bucket lists. It is derived from `min`/`maxExclusive`, never from parsing labels.
- **Text extras:** `ChartExtra.values` widens to `readonly (number | string | null)[]`. A string value is shown as-is in the tooltip line (no `format`) and the table cell, and written to the CSV as a text cell through the same formula guard as labels. A numeric value behaves as today. The table row's raw `values` widen the same way (`chartTableToCsv` already quotes text). The alternative, a separate `textExtras` prop, was rejected: it would add a second tooltip/table path to every wrapper.
- **Wiring:** a `bucketsExtra(buckets, unit)` helper (`chartTable.ts`, beside `filmsExtra`) returns `{ label: 'Includes', values: texts }`. Dashboard and the Ratings/Runtime tabs pass it in `extras` (with `filmsExtra` where already present).

## Risks / Trade-offs

- [Widening the value type touches every extras consumer] → Only `chartTable.ts` reads raw values. The wrappers pass extras through. Type-check plus the `chartTable` unit tests cover it.
- [Tooltip gets long on the Dashboard mini chart] → One short line ("4.0 to under 6.0"). Chart.js wraps nothing, but the width is under 20 characters.
