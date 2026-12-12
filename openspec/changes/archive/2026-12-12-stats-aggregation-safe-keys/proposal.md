## Why

The Stats and Dashboard category charts count and average into plain objects keyed by names from
the catalogue (genres, companies, countries, languages, directors, actors). A name that matches an
`Object.prototype` member breaks them (B297, verified 2026-12-11 by running the helpers): a genre
called `constructor` or `toString` is counted as the text `'function Object() { [native code] }1'`,
`__proto__` disappears, and the per-key averages drop both names entirely. The real catalogue has
none of these today, but names come from TMDB and from hand edits, and the failure is silent
(IDEAS.md Batch K P1.3).

## What Changes

- `groupByField`, `averagesBy` and `medianBy` (`src/utils/statsHelpers.ts`) accumulate in a `Map`
  and return `Object.fromEntries(...)`, so every name is an own property with a numeric value.
  Their return shapes don't change, so no caller changes.
- Unit tests feed each of the three functions the names `constructor`, `toString` and `__proto__`
  (as list cells and as single values) and check the counts and averages, plus `topNWithOther` and
  `topN` over such a record.
- `BUG_BACKLOG.md` logs B297 (§3ai) and marks it fixed when this change lands.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `analytics-drilldown`: a new requirement that every category name from the catalogue, including
  ones that look like built-in property names, is counted and averaged like any other.

## Impact

- Code: `src/utils/statsHelpers.ts` (three functions).
- Tests: `tests/unit/statsHelpers.test.ts`.
- Docs: `BUG_BACKLOG.md` (B297), `IDEAS.md` Batch K P1.3 marked done, CHANGELOG.
- No API, bundle or dependency change. Goes before `stats-helpers-tidy`, which moves code out of the
  same file.
