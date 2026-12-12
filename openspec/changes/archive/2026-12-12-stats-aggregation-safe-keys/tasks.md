## 1. Fix

- [x] 1.1 `src/utils/statsHelpers.ts`: `groupByField` (both the list and the single-value paths), `averagesBy` and `medianBy` accumulate in a `Map` and return `Object.fromEntries(...)`; same return types, same key order
- [x] 1.2 `tests/unit/statsHelpers.test.ts`: for each of the three, movies whose names are `constructor`, `toString` and `__proto__` (list cells and single values) give numeric counts / averages / medians for every name, nothing dropped, other categories unchanged; `topN` and `topNWithOther` over such a record keep the names

## 2. Records

- [x] 2.1 `BUG_BACKLOG.md`: B297 in a new §3ai (found by the 2026-12-11 Batch K idea review), marked fixed by this change; header line updated
- [x] 2.2 `IDEAS.md` Batch K P1.3 marked ✅ Done (`stats-aggregation-safe-keys`); CHANGELOG entry

## 3. Verify

- [x] 3.1 Narrowed runs (wait for the go-ahead): `npx tsx --test tests/unit/statsHelpers.test.ts`, `npx eslint src/utils/statsHelpers.ts tests/unit/statsHelpers.test.ts`, `npm run type-check`
