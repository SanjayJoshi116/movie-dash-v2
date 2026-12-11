## Why

The Stats page's Release Year Range lives only in component state. Drill down from a scoped chart and
press Back, and Stats comes back unscoped; a reload or a shared `/stats?tab=ratings` link loses it
too. And year is the only way to narrow Stats: the Movies page can filter by language, genre,
director, actor, keyword, vote, runtime, revenue and search, but there is no way to chart *that*
set. Both are now cheap: the Movies address format (`filtersToSearch`/`filtersFromSearch`) and the
pure `filterMovies()` exist since 0.17.0/0.19.0 (IDEAS.md Batch I1 P2.4 and P1.2, reviewed
2026-12-11).

## What Changes

- The Stats scope lives in the address, in the Movies filter format: `/stats?tab=ratings&year=1990-1999`
  (and any other Movies filter parameter). The year slider writes `year=`; Back, Forward, reload and a
  shared link all restore the scope. Edits replace the current entry, like `?tab=`.
- Movies gets a "Stats for these N movies" button while a search or filter is active; it opens
  `/stats` scoped to exactly the Movies page's filters and search (a snapshot: later Movies edits
  don't follow).
- Stats shows a scope other than the year range as removable chips (the Movies chips, "Clear all"
  included); the year range stays on its slider. Unknown, invalid and Movies-only parameters
  (`sort`, `movie`) are ignored.
- The movie count beside the range becomes a link that opens Movies with the same scope.
- Drill-downs from a scoped Stats page carry the whole scope, intersected with the clicked element.
  When the result can't be written as Movies filters (a filter the scope already narrows to two or
  more values in "any" mode, and the click picks a value outside them), Stats explains why in an
  alert instead of opening a wrong list.
- The empty state ("No movies released in this range") covers any scope with no movies; its button
  clears the scope.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `analytics-drilldown`: Stats drill-downs respect the whole scope, not only the year range; the
  year-range clamp also corrects the address; the empty state covers any scope. New: the scope is
  in the address, Movies opens a scoped Stats page, the scope is shown and edited as chips, and an
  inexpressible drill-down is explained.

## Impact

- `src/pages/Stats.tsx`: scope read from the address (`filtersFromAddress`), filtered with
  `filterMovies`, written back with `replace`; chips via `ActiveFilters`; count link; alert.
- `src/contexts/DrilldownContext.tsx`: the scope becomes a `FilterState`; the merge moves into a
  pure, unit-tested `src/utils/drilldownScope.ts`.
- `src/utils/filterUrl.ts`: one Stats address builder (`tab` first, then the filter parameters).
- `src/pages/Movies.tsx`: the "Stats for these N movies" button.
- Bundle: Stats gains `filterMovies`, `filterChips`, `ActiveFilters` (Stats route budget 60 kB,
  43 kB today). No server change.
- Tests: new unit tests (`drilldownScope.test.ts`, Stats address in `filterUrl.test.ts`); new e2e
  suite "Stats scope"; existing Stats e2e that expect a bare `/stats?tab=…` keep passing (an
  unscoped page writes no filter parameter).
