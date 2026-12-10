## Context

The Movies page's filters are hand-written per field in nine places: `FilterState` +
`DEFAULT_FILTERS` (`src/types/movie.ts`), `sanitizeFilters` (`usePersistedFilters.ts`),
`LIST_PARAMS`/`RANGE_PARAMS` (`filterUrl.ts`), `isFiltersActive` + `buildFilterChips`
(`filterChips.ts`), the three `Select`s and four `RangeSlider`s (`FiltersDrawer.tsx`), the inline
predicate in `Movies.tsx` (~50 lines in a `useMemo`), and the e2e helpers. `useDrillDown` builds a
`Partial<FilterState>` and the address (`filtersToSearch`), so the flat shape is part of three
contracts: session storage, the address and drill-down presets.

Real catalogue (1,989 rows): Actors 3,980 distinct names, Country 42, Company 1,525, Keywords
4,559 (filled on 1,276 rows; `Keywords/Tags` is not a `Movie` field or a `CATALOGUE_COLUMNS` entry,
it is an extra key kept by `normalizeMovie`). Missing: 30 posters, 0 directors, 92 runtimes, 303
ratings, 16 release dates.

## Goals / Non-Goals

**Goals:**
- One declaration per filter; adding the next list filter is one table entry plus its
  `FilterState` field.
- A pure `filterMovies` the unit tests and `tests/helpers.ts` share with the page.

**Non-Goals:**
- Range filters stay four hand-tuned sliders (their steps, spans and clamps differ); the table only
  lists them for the address, chips, active check and predicate.
- No change to drill-downs, the search, or the sliders (`movies-revenue-and-view` changes revenue).
- Missing revenue is not a missing-data option (54 % of rows; TMDB has no figure, so a refresh
  can't fix it).

## Decisions

**1. `FilterState` stays flat.** New fields: `actors`, `countries`, `companies`, `keywords`,
`missing` (all `string[]`) and `matchAll: string[]` (the keys of list filters in "all" mode).
*Alternative:* a nested `lists: Record<FacetKey, { values, mode }>`. Rejected: it would break every
saved session, the existing address tests and the drill-down presets for no user-visible gain.
`sanitizeFilters` fills missing fields with defaults, so a session saved before the change restores.

**2. The table: `src/utils/filterFacets.ts`.**
```
LIST_FACETS: { key, param, label, values(movie): string[], multi, options?, optionLabel?, normalizeParam? }[]
  languages lang      Language   [Language]                       multi:false  label getLanguageName, param lower-cased
  genres    genre     Genre      splitNames(Genres)               multi:true
  directors director  Director   [Director]                       multi:false
  actors    actor     Actor      splitNames(Actors/Actresses)     multi:true
  countries country   Country    splitNames(Production Country)   multi:true
  companies company   Company    splitNames(Production Company)   multi:true
  keywords  keyword   Keyword    splitNames(Keywords/Tags)        multi:true   (untyped read, string-guarded)
  missing   missing   Missing    missingFields(movie)             multi:false  options: poster director runtime rating date
RANGE_FACETS: { key, param, label, value(movie) from movieNumbers, chip(range) }[]   year vote runtime revenue
```
Table order is the address order, so existing addresses keep their canonical form: `q`, `lang`,
`genre`, `director`, then the new lists, then `all`, then the ranges. `values(movie)` results are
cached per movie object and facet (`WeakMap`, like the search haystack): the counts below call it
many times per render. `missingFields` uses `movieNumbers` (`runtime`/`vote` `null`) and blank
`Poster URL`/`Director`/`Release Date`, the existing unknown rules.

**3. `filterMovies(movies, filters, searchTerm)` in `src/utils/filterMovies.ts`**, built on an
exported `matchesFilters(movie, filters, searchTerm, except?)`. `except` skips one list facet
(used by the counts). `searchTerm` is a separate argument because the page filters with the
debounced search, not `filters.search`. A facet matches when its selection is empty, or the movie's
values contain any (default) / every (`matchAll` includes the key and the facet is `multi`)
selected value.

**4. Counts are computed in the drawer, only while it is open.** For each list facet: the movies
passing `matchesFilters(…, except: facet)` (or without `except` in "all" mode, so the count is the
result of adding that option), then a tally of their `values`. About 8 facets × 2k rows per filter
change: a few milliseconds. The drawer gets `searchTerm` as a new prop. Options keep `label` = the
plain name (tags and `optionFilterProp="label"` search stay as today); the count is drawn by
`optionRender`, and `disabled` = count 0 and not selected.

**5. Any / All UI.** A small `Segmented` ("Any" | "All", named "<Label> match") beside the label of
each `multi` facet. The mode is stored only while the facet has a selection: removing the last value
(chip, picker, "Clear all") drops it from `matchAll`, so an empty filter never leaves an `all=`
parameter behind. `isFiltersActive` ignores `matchAll`.

**6. Chips.** One chip per value as today; in "all" mode the label reads `Genre (all of): Action`.
Missing-data chips use the option names (`Missing: Poster`).

**7. Address.** List facets repeat their parameter (one value each), as `genre` does. `all` repeats
the facet's parameter name (`all=genre&all=actor`); unknown names are ignored. `missing` values
outside the five options are dropped by `sanitizeFilters` (an address is untrusted input).

## Risks / Trade-offs

- [4.5k-option pickers] → antd `Select` virtualises its list; search filters by label.
- [Option labels are counts-free, so typing "12" won't match a count] → intended: search is by name.
- [Disabled options make an over-filtered drawer look empty] → selected ones stay enabled and the
  chips row shows what to remove.
- [Keyword cells written by the retired Python tools may use another separator] → `splitNames`
  splits on commas like every other list column; such a cell becomes one long keyword, same as
  today's display.

## Migration Plan

None on the server or the CSV. Old session filters and old addresses restore as before (decision 1,
spec "Bookmark from before the new filters").
