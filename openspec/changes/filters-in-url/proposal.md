## Why

A filtered Movies view has no address. Drill-downs travel in hidden router state and the filters live in `sessionStorage`, so "Dramas 2010–2015 rated 7+" can't be bookmarked, reopened in a new tab, or kept when site storage is blocked. Several other ideas assume filters in the URL (Batch F P2.4 "View all", G P2.1 facet table, H P2.1 shared sort, I1 scope); saved views (Batch E P3.3, removed on review) become plain bookmarks once this exists.

IDEAS.md Batch E P2.1 (reviewed 2026-12-09; open question settled the same day: the URL always reflects the filters).

## What Changes

- The Movies page's address always reflects its filters: `/movies?q=nolan&genre=Drama&year=2010-2015&vote=7-10`. Only active filters appear; no filters = bare `/movies`. Editing filters rewrites the address without adding history entries; typed search is written once the search applies (after the debounce).
- Opening an address with filter parameters shows exactly those filters (checked field by field, ranges clamped to the data like restored filters) and saves them for the session.
- Opening `/movies` without parameters restores the session's filters as today (a new tab starts clean), and the address then shows them.
- Drill-downs (Dashboard, Stats) navigate to such an address (a history entry, so Back returns to the chart) instead of passing hidden router state. Stats' year-scope intersection is unchanged.
- Pure encode/decode helpers with unit tests (round trip, names with commas or `&`, invalid input).

## Capabilities

### New Capabilities
(none)

### Modified Capabilities
- `movie-browsing`: "Drill-down filters are the first filters shown" (drill-downs are addresses), "Restored filters are valid" (filters from the address are checked and clamped too); new requirement "A filtered view has its own address".

## Impact

- Client: new `src/utils/filterUrl.ts`; `src/hooks/usePersistedFilters.ts` (initial state from the address, else storage); `src/pages/Movies.tsx` (address sync, router-state hand-off removed); `src/contexts/DrilldownContext.tsx` (builds the address).
- Lint: the `presetFilters` router-state rule stays but loses its `DrilldownContext.tsx` exception (nothing may pass filters in router state); `tests/unit/lintRules.test.ts` wording.
- Tests: new `tests/unit/filterUrl.test.ts`; e2e: exact `toHaveURL('/movies')` checks after drill-downs become path checks (`tests/helpers.ts` helper); new tests for bookmark/reload/new tab/Back.
- Docs: CLAUDE.md (`usePersistedFilters`, drill-downs, lint list), IDEAS.md Batch E P2.1 status and the pointers in Batches F–I.
- Touches `Movies.tsx` like `movie-numbers-layer` (different regions); whichever lands second rebases.
