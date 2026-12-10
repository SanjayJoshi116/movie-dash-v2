## Why

The Filters drawer offers only Language, Genre and Director. Actors, countries, companies and keywords
are in every imported row but can only be found by typing them into the search, which matches any
field, so "films with this actor" or "films made in Japan" can't be asked. Genres match *any* selected
value, so "Action **and** Comedy" is impossible. Options carry no counts, so choosing one is trial and
error. And "which rows need fixing?" (no poster, no runtime, unrated) has no answer in the app,
although bulk "Refresh from TMDB" is there to fix them. Adding any one of these today means editing
about nine places by hand (`IDEAS.md` Batch G, P1.2 and P2.1–P2.5, reviewed 2026-12-10).

## What Changes

- The Movies filter predicate moves out of `Movies.tsx` into a pure, unit-tested function. Unit
  tests then prove the bucket ↔ filter rule (each bucketed chart's count equals the list its
  drill-down opens) without clicking canvas pixels.
- One table declares every list filter (key, address parameter, label, how to read its values from
  a movie) and every range filter. The drawer, the chips, the active check, the restore check, the
  predicate and the address encoding are all driven by it.
- New list filters in the drawer: **Actor**, **Country**, **Company**, **Keyword** (each a
  comma-joined catalogue column), and **Missing data** (poster, director, runtime, rating, release
  date).
- Each multi-valued filter (Genre, Actor, Country, Company, Keyword) gets an **Any / All** choice.
  "All" lists only films that have every selected value. The chip says which ("Genre: all of
  Action, Comedy").
- Every list-filter option shows how many films it would return, given the other active filters.
  Options that would return none are disabled unless already selected.
- New address parameters: `actor`, `country`, `company`, `keyword`, `missing` (repeated, one value
  each, like `genre`), and `all` (repeated, naming the filters in "All" mode). Existing parameter
  names don't change, so bookmarks keep working.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `movie-browsing`: new list filters, a match-all mode, option counts and a missing-data filter;
  the filtered address carries the new filters.

## Impact

- `src/types/movie.ts` (`FilterState`, `DEFAULT_FILTERS`), new `src/utils/filterFacets.ts` and
  `src/utils/filterMovies.ts`, `src/utils/filterUrl.ts`, `src/utils/filterChips.ts`,
  `src/hooks/usePersistedFilters.ts` (`sanitizeFilters`), `src/components/FiltersDrawer.tsx`,
  `src/pages/Movies.tsx`.
- Session-saved filters from before the change restore with the new filters at their defaults.
  Drill-downs (`useDrillDown`) are unchanged: they set a subset of `FilterState`.
- Tests: new `tests/unit/filterMovies.test.ts`; `filterUrl`, `persistedFilters` and
  `filterChips`-related unit tests extended; e2e "Movies Advanced Filters" and "Filters in the
  address" suites extended. No server change, no new dependency.
- Lands first of the three Batch G changes: `movies-search-feedback` and `movies-revenue-and-view`
  also touch `Movies.tsx`/`FiltersDrawer.tsx`.
