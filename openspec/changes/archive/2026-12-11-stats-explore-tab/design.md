## Context

`TopNExplorer` ranks with a `switch` (`getMetricValue`) and a `DATE_METRICS` special case, renders
stacked `div`s, and keeps the metric in `useState`. `ExploreTab` builds the decade × genre matrix
inline (top 10 genres, decades with a dated movie) and passes `{ x, y, v }` points to `MatrixChart`,
which has no click wiring (`useClickHandlers` exists for every other clickable wrapper). The
Dashboard hosts the lazy `MovieDrawer` (`retryableLazy`, mounted on first open, `ChunkErrorBoundary`
with an inline `Alert`). `ratingPool()` is the one vote rule; `isReleased(movie, today)` the one
released rule. See proposal.md for why.

## Goals / Non-Goals

**Goals:**
- Rankings and heatmap figures as pure, unit-tested functions; the components only render.
- One drawer host on Stats that the Overview change (`stats-overview-honest`) can reuse.

**Non-Goals:**
- Previous/Next in the Stats drawer (no on-screen list order beyond the 10 rows; the Dashboard's
  drawer has none either).
- A chosen N (10 stays), box office / budget / ROI rankings (Box Office tab has Top 20 charts).
- Drill-downs from the Top 10 rows themselves (they open the film).

## Decisions

**1. Metric table.** `TOP_N_METRICS` in `src/utils/topNMetrics.ts`: `{ key, label, pool(movies, today),
value(n: MovieNumbers) → number | null, dir: 'desc' | 'asc', format(movie, n) → string }`.
`rankTopN(movies, key, today, n = 10)` filters `value !== null`, sorts by `dir` (ties keep catalogue
order), slices. Pools: Highest/Lowest Rated → `ratingPool(movies).pool`; Most Recent →
`movies.filter(m => isReleased(m, today))`; others → all. Oldest keeps its year fallback
(`releaseTime ?? Date.UTC(year, 0, 1)`) as a `value`, sorted ascending; Most Recent uses the same
value descending, so the undated are out of both. The `cutoffApplied` flag for "min. 50 votes" comes
from `ratingPool`. Alternative: keep the `switch`; the table makes adding Lowest/Shortest one line
each and is testable without React.

**2. Formatting from numbers, not strings.** Rating `vote.toFixed(1) + ' / 10'`, runtime
`${runtime} min`, votes `voteCount.toLocaleString('en-US') + ' votes'`, dates `formatDateDDMMYYYY`
(year alone when only the year is known).

**3. Session metric.** `sessionStorage` key `movieDash_topNMetric_v1`, read once in the state
initialiser and checked against `TOP_N_METRICS` (an old `most_popular` falls back to Highest Rated),
written on change, try/catch like the other preferences.

**4. Ordered list, name buttons.** `<ol className="plain-list">` with `<li>`s; the rank badge is
`aria-hidden` (the list position is announced). The movie name is a `.movie-name-button` `<button>`
(not an `<a>`: Stats has no per-movie address; the drawer opens in place). The detail line joins only
non-blank `Director`/`Genres`.

**5. One drawer host on Stats.** `Stats.tsx` owns `selectedMovie` and renders the lazy drawer
exactly like the Dashboard (mount on first open, kept mounted for the close animation,
`ChunkErrorBoundary` + `Alert` + `retryFailedLazies()`), **outside** `DrilldownScopeProvider`, so
the drawer's tag drill-downs are unscoped. A tiny `StatsMovieContext` (`openMovie(movie)`) in
`src/components/StatsTabs/statsMovie.ts` lets any tab open it; outside the provider it is a no-op.
The drawer shows the catalogue's current copy (looked up by id), as on Movies.

**6. Heatmap figures.** `decadeGenreMatrix(movies, topGenres)` in `src/utils/heatmap.ts` returns
`{ decades, genres, counts[decade][genre], decadeTotals, genreTotals }` (decade totals count every
dated movie of the decade, not only top-genre ones, so "share of decade" means "of that decade's
films"). `cellValue(mode, cell)` gives count or a percentage (0 when the total is 0). ExploreTab
keeps a `Segmented` ("Heatmap values": Count / % of decade / % of genre) in component state.

**7. MatrixChart click and format.** It gains `onElementClick`/`isClickable` (spread
`useClickHandlers` into the options, as the other wrappers do; the click index is the flat data
index) and an optional `formatValue(point)` for the tooltip label, read through `useLatest`. Colour
alpha follows `v` (the shown value), so data points carry the shown value plus `count` for
clickability (`count > 0`). The click calls `drillDown({ genres: [g], yearRange: [d, d + 9] })`,
which the Stats scope intersects.

## Risks / Trade-offs

- [Removing "Most Popular" changes a visible option] → noted as BREAKING (UI) in the proposal; a saved
  session value falls back to Highest Rated.
- [e2e finds matrix cells by the pointer cursor] → reuse `findPointer`/`pointerRuns`; the template
  CSV has few decades, so the test mocks rows spanning two decades.
- [Drawer delete from Stats] → the drawer's Delete + Undo work as on the Dashboard (refetch); the
  Top 10 re-ranks from the refreshed catalogue.
