## Why

`normalizeMovie` guarantees every catalogue field is a string, so each view parses the numbers it needs again: about 48 `parseInt`/`parseFloat`/`Date.parse` calls on Release Year, Vote Average, Vote Count, Runtime, Popularity Score, Revenue, Budget and Release Date across 12 files (counted 2026-12-09: `MovieCardGrid` 14, `RuntimeTab` 8, `MovieTable` 6, …). The project's unknown-value rules (vote ≤ 0 = unrated, runtime ≤ 0 = unknown, revenue ≤ 0 = unknown) are re-applied at each site, and the sites have already drifted (`Movies.tsx` and `filterSpans.ts` read Runtime with `parseInt`, everything else with `parseFloat`). Upcoming ideas (Batch H P1.2 "unknown values always sort last", Batch K's aggregations) need one place to ask "is this value known?".

IDEAS.md Batch E P2.2 (reviewed 2026-12-09).

## What Changes

- New `movieNumbers(movie)` helper returning every numeric field already parsed, with `null` for unknown under the project's rules, cached per row object (`WeakMap`, like the search fold cache): one parse per row per load.
- Every catalogue-number parse in `src/` goes through it; `parseVote` and `parseRevenue` remain as thin wrappers for existing callers and tests.
- Unit tests pin the rules (blank, `N/A`-normalised blanks, `0`, negatives, decimals, `$`/comma revenue, unparseable dates, the real 1970 timestamp `0`).
- No visible behaviour change: sorters keep treating unknown as `0`, filters and charts keep their current exclusions. Changing sort order for unknowns stays with Batch H P1.2.

## Capabilities

### New Capabilities
(none)

### Modified Capabilities
(none — a refactor; the unknown-value behaviour is already specified in `analytics-drilldown` and `movie-browsing` and does not change. `skip_specs: true`.)

## Impact

- New `src/utils/movieNumbers.ts`; edits in `src/components/{MovieCardGrid,MovieTable,MovieDrawer,TopNExplorer}.tsx`, `src/components/StatsTabs/{Overview,Explore,Ratings,Runtime,BoxOffice,People}Tab.tsx`, `src/pages/{Dashboard,Movies,Stats}.tsx`, `src/utils/{filterSpans,statsHelpers}.ts`.
- Tests: new `tests/unit/movieNumbers.test.ts`; existing unit and e2e suites unchanged (they are the regression check).
- Docs: CLAUDE.md (`statsHelpers` / unknown-value paragraphs point to `movieNumbers`), IDEAS.md Batch E P2.2 status.
- Touches `Movies.tsx` like `filters-in-url` (different regions); whichever lands second rebases.
