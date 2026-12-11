## Context

`OverviewTab` keeps `counts` state, a `setInterval` per counter, `intervalsRef`/`prevTargetsRef`
(reset in cleanup for StrictMode), and under reduced motion shows `shown` = the final values. The
`MetricGroupCard` renders values as plain text; `value: null` already renders "—" with no suffix
(Earliest/Latest Release use it). Runtime values come from `validRuntimes` (`movieNumbers().runtime`,
`null` = unknown) but default to 0. See proposal.md for why.

## Goals / Non-Goals

**Goals:**
- Overview figures computed once per scope, rendered directly.
- Cards that name a film or year lead to it, through the existing drawer host and drill-downs.

**Non-Goals:**
- The page heading outline (Batch O P1.1).
- Making the Movies/Catalogue counts (Total Movies, Languages, Genres, Directors) operable: the tabs
  and the count link (`stats-scope-in-address`) already lead there.

## Decisions

**1. Delete the animation.** `shown` becomes the computed values; remove `counts`, `intervalsRef`,
`prevTargetsRef`, the effect and the `useReducedMotion` import; delete `StatsCounters` from
`types/movie.ts`. Alternative (rejected on review 2026-12-11): one `requestAnimationFrame` loop from
the previous value. The Dashboard has no count-up, and the numbers are the content.

**2. Figures as nullable values.** A small pure `overviewFigures(movies)` (in `OverviewTab.tsx` or
`statsHelpers.ts`, unit-tested) returns `avgRuntime`, `longest`, `shortest`, `totalRuntime` as
`number | null` (null with no known runtime), plus the film lists behind longest/shortest
(`movies` with that runtime), `earliest`/`latest`. Hours/Days/Years derive from `totalRuntime`.

**3. Card actions.** `GroupMetric` gains an optional `action?: () => void`; when set and the value
isn't `null`, the value renders as a `<button className="metric-value-button">` (index.css reset,
like `.movie-name-button`) containing the value and suffix, its accessible name being the label plus
the value ("Longest Runtime, 238 mins"). Actions: one film → `openMovie(film)` (`useOpenMovie`, from
`stats-explore-tab`); several → `drillDown({ runtimeRange: [r, r] })` (runtime is whole minutes, so
the inclusive range is exact); years → `drillDown({ yearRange: [y, y] })`. Drill-downs go through the
scoped `useDrillDown`, so they stay inside the Stats scope.

## Risks / Trade-offs

- [A tie on runtime drills down by runtime only] → within the Stats scope, so it lists exactly the
  tied films of the scope.
- [Value buttons change the card's text layout] → the reset class keeps font, colour and size; the
  stat value contrast test (`statAccents`) still covers the colours.
- [Depends on `stats-explore-tab`] → listed in the proposal; tasks start with a check that
  `useOpenMovie` exists.
