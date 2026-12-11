## Why

Stats Overview's five summary numbers count up from 0 via `setInterval` on every scope change: up to
~500 renders, values a screen reader can catch mid-count, and every number restarting from 0 when the
year slider moves one year. Its "Watch Time" card says "Hours / Days / Years Watched", but the CSV is
a catalogue, not a watch log (personal Watched columns were dropped in Batch F). With no known runtime
in scope, the Runtime card shows "0 mins" instead of "—". And the metric cards name films and years
without leading to them (IDEAS.md Batch I1 P1.3 and P2.5, reviewed 2026-12-11; the count-up is to be
dropped, not rewritten).

## What Changes

- **BREAKING** (UI): the Overview count-up is removed. Summary numbers show their final values at once,
  with or without reduced motion.
- "Watch Time" becomes "Total runtime", its rows "Minutes / Hours / Days / Years".
- With no known runtime in scope, Average/Longest/Shortest Runtime and the Total runtime rows show "—".
- Longest and Shortest Runtime open their film's details drawer (the Stats drawer host from
  `stats-explore-tab`); when several films share the value, they open the Movies page listing them.
  Earliest and Latest Release open the Movies page for that year (within the Stats scope).

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `accessible-ui`: the reduced-motion requirement no longer mentions a count-up (there is none).
- `analytics-drilldown`: new requirements for honest Overview labels, unknown runtimes, and metric
  cards that open what they name.

## Impact

- `src/components/StatsTabs/OverviewTab.tsx`: remove the intervals, `prevTargetsRef`, `counts` state
  and `useReducedMotion` use; `MetricGroupCard` gains an optional per-metric action.
- `src/types/movie.ts`: delete `StatsCounters` (used only by the count-up).
- CLAUDE.md: drop the StrictMode ref-gating gotcha's Overview example (keep the rule).
- Depends on `stats-explore-tab` (the Stats drawer host and `useOpenMovie`). Implement after it.
- Tests: "Reduced motion › Stats Overview shows its final numbers…" still holds; new e2e for labels,
  "—" values and card actions.
