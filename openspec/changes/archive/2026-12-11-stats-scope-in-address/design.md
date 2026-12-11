## Context

`Stats.tsx` keeps `yearRange` in `useState`, filters `scopedMovies` by `movieNumbers().year`, and
wraps the tabs in `DrilldownScopeProvider yearRange={…}`; `useDrillDown()` intersects a preset's
`yearRange` with it and pushes `/movies?…` (`filtersToSearch`). `?tab=` is synced to the shown tab by
a `replace` effect. The Movies page reads its filters from the address once on mount
(`filtersFromAddress`) and keeps the address equal to its state; `filterMovies(movies, filters,
searchTerm)` is pure, and its year range drops undated movies exactly as Stats' scope does today.
`ActiveFilters` + `buildFilterChips` render the Movies chips. See proposal.md for why.

## Goals / Non-Goals

**Goals:**
- One scope model: a `FilterState` read from the Stats address, the same format and parser as Movies.
- Drill-downs that are correct for any scope, or explained when Movies filters can't express them.

**Non-Goals:**
- Session restore of the Stats scope (a bare `/stats` starts unscoped; Back/reload use the address).
- Editing non-year filters on Stats beyond removing chips (no Filters drawer on Stats).
- The Movies sort or open movie on Stats (ignored parameters).
- Dashboard drill-downs (unscoped, unchanged).

## Decisions

**1. The address is the state.** Stats derives `scope` from `location.search` on every render
(`filtersFromAddress(search, DEFAULT_FILTERS) ?? DEFAULT_FILTERS`, memoized on the search string)
instead of copying it into state. Edits (`slider commit`, chip removal, Clear all, Reset) call
`navigate({ search }, { replace: true })`. So Back/Forward need no `prevAddress` sync, and there is no
state ↔ address drift. Alternative: Movies' pattern (state + `replace` effect + `prevAddress`); it
exists there because the debounced search and the range clamp must render before the address catches
up, and Stats has neither a live search box nor typed input.

**2. One address builder.** `statsSearch(tab, filters)` in `filterUrl.ts`: `tab=` first, then
`filtersToSearch(filters)`'s parameters in their fixed order. The `?tab=` effect and every edit use
it, so the order is stable and an unscoped page is exactly `?tab=<key>` (existing e2e expectations).
The scope's search is `filters.search` trimmed (Movies writes `q` only for a search with words).

**3. Clamp in render, correct in the effect.** The shown year range is `clampRange(scope.yearRange,
yearMin, yearMax, true)` (no overlap or full span → `null`), computed from the catalogue's bounds as
today. The `replace` effect writes `statsSearch(activeTab, shownScope)` whenever it differs from the
address, so an out-of-data or stale range is corrected the same way `?tab=` is. This replaces the
`prevBounds` render-phase block.

**4. Drill-down merge is a pure function.** `mergeDrilldown(scope, preset)` in
`src/utils/drilldownScope.ts` returns `{ kind: 'ok', filters }`, `{ kind: 'empty' }` (a year/range
intersection that can't contain the element: nothing happens, as today) or
`{ kind: 'inexpressible', facet, value }`:
- ranges: intersect the preset's range with the scope's (either side `null` = the other);
- search: the scope's;
- each list facet the preset sets (charts set one value), with scope values `S`:
  - `S` empty → the preset's values, "any";
  - scope in "all" mode → `S ∪ P`, "all";
  - scope "any", one value: `P = S` → `S`; else a multi-valued facet → `S ∪ P`, "all"; a single-valued
    facet (language, director) → `empty` (no movie has two languages, so the chart couldn't show it);
  - scope "any", two or more values: `P ⊆ S` → `P`, "any"; else → `inexpressible`.
`DrilldownScopeProvider` takes `scope: FilterState | null` and `onInexpressible(facet, value)`;
`useDrillDown()` navigates only on `ok`. Unit-tested over every branch.

**5. Inexpressible clicks get an alert, not a disabled cursor.** Teaching every chart's
`isClickable` about the scope would touch all six tabs for a rare case (a scope with 2+ "any" values
on the very facet a chart plots). Stats shows a closable `Alert` (`role="alert"`) above the tabs:
"Comedy within Drama or Horror can't be opened as Movies filters. Narrow the Genre scope to one value
first." Facet labels come from `LIST_FACETS`, values through `displayFacetValue`.

**6. Chips exclude the year range.** `ActiveFilters` gets `{ ...scope, yearRange: null }`, and its
`onChange` puts the current range back before navigating; "Clear all" clears everything, the range
too. The slider stays the year control; showing a year chip next to it would be a second control for
one value.

**7. Movies' button** sits in the toolbar beside Export, shown while `filtersActive` (debounced
search, same as the file name rule), labelled "Stats for these N movies" (`formatMovieCount`), and
navigates (push) to `/stats` + `statsSearch('overview', filters with the debounced search)`. A push,
so Back returns to the Movies list.

**8. The count link** is a React Router `Link` to `/movies` + `filtersToSearch(shownScope)`.

## Risks / Trade-offs

- [Stats route grows by `filterMovies`, `filterChips`, `ActiveFilters`] → all small and some already
  on landing; `check:bundle` enforces the 60 kB Stats budget (43 kB today).
- [`filterMovies` on every scope change for ~2k rows] → same cost as the Movies page; memoized on the
  scope and the catalogue.
- [A scope's search uses `matchesSearch`, so Stats now depends on the language table for language
  names in search] → the table is already a shared lazy chunk (`languages`), used by Stats tabs.
- [Existing e2e expecting `/stats?tab=…` exactly] → unscoped pages write no filter parameter;
  "Stats drill-down carries the Release Year Range scope" keeps passing with the address-based range.
- [Deriving from the address means a slider drag can't render ahead of the commit] → `RangeSlider`
  keeps its own draft while dragging and commits on release, as today.

## Migration Plan

None: no stored data changes. Old `/stats?tab=…` links keep working unscoped.
