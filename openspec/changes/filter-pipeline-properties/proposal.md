## Why

The Movies and Stats filter pipeline is pure end to end — address ↔ filters (`filtersToSearch`,
`filtersFromAddress`), validation (`sanitizeFilters`), the predicate (`filterMovies`), the chips
(`buildFilterChips`, `isFiltersActive`) and the scoped drill-down merge (`mergeDrilldown`) — and its
bugs have come from combinations nobody listed: a repeated value in the address, `lang=EN`, a range
covering all the data, a drill-down into a scoped Stats page (B255, B256 and the
`stats-scope-in-address` merge rules). Each piece has hand-picked unit tests; none checks the pieces
against each other on random combinations. The Batch L generator style (seeded, replayable) makes
that cheap in `node:test` (IDEAS.md Batch M P3.1).

## What Changes

- **Shared seeded helpers.** The PRNG part of `server/__tests__/generate.ts` (`mulberry32`, `seeds`,
  `seedLabel`, `int`, `pick`) moves to `tests/seeded.ts`, imported by both the server generator and
  the new unit test, so there is one copy and one `MOVIE_DASH_SEED` rule.
- **Generated filter properties** (`tests/unit/filterPipeline.test.ts`), over seeded random
  `FilterState`s (every list facet, Any/All, the four ranges, quoted and multi-word searches, names
  with commas and accents) and random movie rows:
  1. **Address round trip:** reading back the address written for a filter state gives the same
     state, apart from the documented rules (a search without words is no search, "all" only with a
     selection, `lang` lower-cased, repeated values once).
  2. **Chips match the state:** one chip per search, list value and range; `isFiltersActive` is true
     exactly when there is a chip; removing a chip removes only that part.
  3. **A range covering the data filters nothing but unknowns:** with a range from the lowest to the
     highest known value, the result equals the unfiltered result minus the movies whose value is
     unknown.
  4. **A drill-down never widens the scope:** when the merge gives filters, every movie they match
     also matches the scope and the preset; when it says "empty", no movie matches both.
- A failure prints the seed and the filter state as JSON; `MOVIE_DASH_SEED=<n>` replays it.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `dev-quality-gates`: a new requirement that the filter pipeline is tested on generated filter
  combinations, reproducibly, with the failing seed reported.

## Impact

- Tests only: new `tests/seeded.ts`, `server/__tests__/generate.ts` (imports it, re-exports for its
  callers), new `tests/unit/filterPipeline.test.ts`. `tsconfig.node.json` includes `tests/`; the
  server's `rootDir` is the repo root, so its test config can import `tests/seeded.ts`.
- No app code unless a property finds a bug: then the next B-ID, fixed here with a fixed case.
- The existing "Filters in the address" e2e suite stays as the UI check.
- Docs: CLAUDE.md (unit tests list; `tests/seeded.ts` beside the round-trip generator notes),
  README unit-test paragraph, IDEAS.md Batch M P3.1, CHANGELOG.
- Independent of the other Batch M changes.
