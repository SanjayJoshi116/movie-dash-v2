## Why

Three Dashboard figures say less than they appear to (`IDEAS.md` Batch F, reviewed 2026-12-10):
"Most Popular" ranks TMDB's trending score *at import time*, so its top five are all 2024 imports;
a future-dated film from Add Movie's TMDB search would become "Newest Release", top the Recent
Releases and push a real year off the 10-year trend; and three of the four stat cards lift on hover
like the clickable Total Box Office card but go nowhere. All the numbers are computed inside the
component and only tested end to end, so these rules have no unit tests.

## What Changes

- **Most Voted replaces Most Popular** (P2.2): the highlight ranks by vote count and shows it
  ("36,110 votes"). Decided 2026-12-10 over relabelling popularity.
- **Released films only** (P1.2): Newest Release and Recent Releases pick from films released on or
  before today; the release trend ends at the current year when the catalogue has later years.
  Future films still count in Total Movies and everywhere else. No "Upcoming" card (decided 2026-12-10).
- **Every stat card goes somewhere** (P1.3): Total Movies → Stats › Overview, Average Rating →
  Stats › Ratings, Average Runtime → Stats › Runtime (Total Box Office → Box Office, as today).
  Total Movies goes to Stats, not `/movies`, because a bare `/movies` restores the session's saved
  filters and could show fewer films than the card says.
- **Pure dashboard model** (P2.3): the figures move into a pure module that takes today's date,
  with unit tests; the page keeps its cards and layout.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `dashboard-layout`: the Most Popular highlight becomes Most Voted; every stat card navigates;
  highlights, recent releases and the trend ignore future-dated films.

## Impact

- `src/pages/Dashboard.tsx`; new `src/utils/dashboardData.ts` and `tests/unit/dashboardData.test.ts`.
- `tests/app.spec.ts` Dashboard suite: the highlight label, the "unknown values" test's 2030 row
  (it would no longer be the newest), new stat-card and future-date tests.
- Specs: `dashboard-layout`. No server, data-format or bundle change.
- `dashboard-starting-points` builds on this change (same file and module); land this one first.
