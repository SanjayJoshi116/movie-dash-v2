## Why

The Explore tab's Top 10 list is the one place on Stats where films are named, yet clicking one does
nothing, and two of its rankings mislead. "Most Popular" ranks TMDB popularity recorded at import
time, so an old import and a new one aren't comparable (the Dashboard dropped it for vote count in
0.18.0). "Most Recent" puts announced, future-dated films first. Values print stored text
("7.25 / 10"). Next to it, the Year × Genre heatmap shows raw counts, so recent decades (most films)
drown out the shifts it should show, its cells can't be clicked, and its columns are decades, not
years (IDEAS.md Batch I1 P1.4, P2.1, P2.3, reviewed 2026-12-11).

## What Changes

- Stats hosts one movie details drawer (the Dashboard's lazy drawer pattern). A Top 10 row's movie
  name opens it. Drill-downs from the drawer's tags are not limited by the Stats scope (they
  describe the film, not a chart).
- The Top 10 list becomes an ordered list; a blank director or genres no longer leaves a stray " · ".
- Metrics: Highest Rated, Lowest Rated (same vote rule), Most Voted (replaces Most Popular), Longest
  Runtime, Shortest Runtime, Most Recent (released films only), Oldest. Values are formatted
  ("8.3 / 10", "142 min", "36,110 votes", dates DD-MM-YYYY). The chosen metric is kept for the
  session. **BREAKING** (UI): "Most Popular" is gone.
- The heatmap becomes "Decade × Genre" with a values switch: Count, % of the decade's films, % of the
  genre's films. A cell with movies drills down to that genre and decade (within the Stats scope).

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `analytics-drilldown`: Top 10 date rankings also exclude unreleased films from "Most Recent". New:
  Top 10 rows open the film; Top 10 rankings compare like with like and show formatted values; the
  heatmap shows shares and drills down.
- `accessible-ui`: the "highest rated" vote rule also applies to "Lowest Rated"; the Top 10 list is
  an ordered list whose movie names are keyboard-operable.

## Impact

- `src/components/TopNExplorer.tsx`: metric table, ordered list, name buttons, session metric.
- New pure `src/utils/topNMetrics.ts` (metrics, ranking, formatting) and `src/utils/heatmap.ts`
  (decade × genre counts and shares), both unit-tested.
- `src/components/StatsTabs/ExploreTab.tsx`, `src/components/Charts/MatrixChart.tsx` (click via
  `useClickHandlers`, a value formatter for tooltips, colour by the shown value).
- `src/pages/Stats.tsx`: lazy `MovieDrawer` host + a small "open movie" context (also used by
  `stats-overview-honest`).
- Bundle: `MovieDrawer` is already a lazy chunk (50 kB budget); Stats only gains the host.
- Tests: Explore e2e updated (metric names, heatmap title); new tests for the drawer, rankings,
  heatmap switch and cell drill-down.
