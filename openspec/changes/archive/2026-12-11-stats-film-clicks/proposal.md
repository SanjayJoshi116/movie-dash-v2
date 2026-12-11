## Why

Six Stats charts are lists of films: Top 50 Longest, Top 20 Highest Grossing / Highest Budget / Most
Profitable / ROI, and the vote scatter. Clicking a bar or point does nothing, though "who is that?" is
the most natural click on the page and Stats already has a movie drawer (`stats-explore-tab`). The
actor and company charts can't be clicked either, though the actors and companies filters have
existed since 0.19.0. The scatter itself is unreadable: vote counts run from 1 to 36,854 (median 65)
on a linear axis, so nearly every film sits pressed against the left edge, and the 10.0-from-one-vote
films it is meant to expose aren't marked (IDEAS.md Batch I2 P1.3, P1.4, reviewed 2026-12-11).

## What Changes

- A bar or point that stands for one film opens that film's details drawer on the Stats page:
  Top 50 Longest Films, Top 20 Highest Grossing, Highest Budget, Most Profitable, Top 20 by ROI, and
  the vote count vs vote average scatter. Their data table rows open the film from the keyboard.
- "Top 15 Actors & Actresses" and "Highest Rated Actors & Actresses" drill down to the Movies page
  filtered by that actor. "Movies by Production Company" drills down by company ("Other" doesn't).
  All of them stay within the Stats scope, like every Stats drill-down.
- The vote scatter gets a logarithmic vote-count axis and a shaded band for films with fewer votes
  than the rating rule needs (50), labelled "Fewer than 50 votes". The band is drawn only while
  that rule applies.
- The language and country charts get their clicks in `stats-tabs-regroup`, where they become
  bar charts.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `analytics-drilldown`: new requirements: film charts open the film; the people and company charts
  drill down; the vote scatter shows which ratings stand on too few votes.
- `accessible-ui`: data table rows also carry a film chart's "open the film" action.

## Impact

- `src/components/Charts/ScatterChart.tsx`: click props (`useClickHandlers`, data table rows
  drillable), `xScale`/`yScale` (`'linear' | 'logarithmic'`), and an optional `xBand` shaded
  region drawn by a small inline plugin (no new dependency).
- `src/main.tsx`: register `LogarithmicScale`. `check:bundle` re-run (`vendor-charts` grows a
  little).
- `PeopleTab`, `RuntimeTab`, `BoxOfficeTab`, `RatingsTab`: click handlers. The figure modules from
  `stats-honest-averages` keep the `Movie` behind each film element.
- Order: after `stats-honest-averages` (it uses its figure modules). `stats-tabs-regroup` builds on
  this change's scatter options.
- E2E: new click / keyboard tests, scatter tick labels.
