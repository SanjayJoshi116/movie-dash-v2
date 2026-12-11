## Why

The "Runtime & Geography" tab mixes two topics. It holds a country chart and a genre chart because
there was room, and genre counts already appear on the Dashboard and in Explore. The tab has no
runtime distribution, although the catalogue's lean to long films is striking: 846 of 1,897 known
runtimes fall in 120–150 min. Two chart forms mislead. Polar area draws value as radius, so double the
count looks four times bigger. The language radar implies an order between unrelated languages, and
neither chart can be clicked. Box Office shows only winners: 72 films lost money, yet a top-20-by-profit
list never shows one. Nothing plots budget against revenue, and a genre's mean revenue is dominated
by its few blockbusters. People counts credits but never the pairings
that recur (IDEAS.md Batch I2 P2.1–P2.5, reviewed 2026-12-11; the tab layout, the dropped inflation
adjustment and the kept extras were decided there).

## What Changes

- **Runtime tab** (renamed from "Runtime & Geography"; the address `?tab=runtime` is unchanged):
  a new "Runtime Distribution" bar chart over the runtime buckets, drilling down to that runtime
  range; "Avg Vote by Runtime Length", "Avg Runtime by Decade", "Top 50 Longest Films" stay. The
  country and genre polar charts leave the tab. **BREAKING** (UI): the genre polar is removed;
  Explore's "Genre Distribution" remains the Stats genre count chart.
- **Overview**: gains "Movies by Country" as a bar chart beside "Movies by Language": 7 largest
  countries plus "Other", distinct colours. Each named country drills down by country.
- **Ratings**: "Average Vote by Language (Top 8)" radar becomes "Average Vote by Language", a sorted
  horizontal bar chart (with the film counts and minimum from `stats-honest-averages`). Each
  language drills down by language.
- **Box Office**: new "Biggest Flops" (the 20 largest losses: revenue below budget, budget of $100K
  or more), each bar opening the film; new "Budget vs Revenue" scatter
  (log–log, films with both values) with a break-even line and a 2.5× line, points opening the
  film; "Average Box Office Revenue by Genre" becomes "Median Box Office Revenue by Genre", with the
  mean and film count beside each median in the tooltip and data table.
- **People**: new "Frequent Director × Actor Pairs": the 15 pairs with the most shared films (at
  least 2; a director acting in their own film is not a pair), each drilling down to the films the
  pair shares.
- The radar and polar area chart wrappers and their Chart.js registrations are removed.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `analytics-drilldown`: "Stats rating averages leave out unrated movies" (the language chart is a
  bar chart now). New requirements: Runtime tab distribution; Box Office losses and budget vs
  revenue; median revenue by genre; director × actor pairs; country and language bars drill down.

## Impact

- `src/pages/Stats.tsx` (tab label), `OverviewTab`, `RatingsTab`, `RuntimeTab`, `BoxOfficeTab`,
  `PeopleTab`; figure modules from `stats-honest-averages` (new: runtime distribution, flops,
  budget/revenue points, `medianBy`, pairs; country moves to `overviewFigures.ts`), unit-tested.
- `ScatterChart` (from `stats-film-clicks`): `guides` (y = ratio·x lines) in the inline plugin.
- Deleted: `src/components/Charts/RadarChart.tsx`, `PolarAreaChart.tsx`, `makePolar`; `main.tsx`
  drops `RadarController`, `PolarAreaController`, `RadialLinearScale`. `check:bundle` re-run
  (`vendor-charts` shrinks).
- E2E: the a11y scan label ("Runtime"), the country co-production test moves to Overview, the
  language radar test becomes a bar test; new tests for each new chart. README, features.txt,
  CLAUDE.md tab descriptions.
- Order: last of the three Batch I2 changes (after `stats-honest-averages` and `stats-film-clicks`).
