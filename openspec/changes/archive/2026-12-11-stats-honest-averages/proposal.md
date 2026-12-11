## Why

The People, Ratings, Runtime and Box Office tabs leave out unknown values (no rating, no runtime, no
revenue), which is right, but they never say so: "Average Box Office Revenue by Genre" stands on 919
of 1,989 films and reads as if it covered all of them. Their average rankings also reward tiny
samples. The #1 "Highest Rated Director" in the real catalogue averages 9.3 from films with 1–5
votes each (three of them 10.0 from a single vote), and "Average Vote by Genre" ranks Western
(3 films) near the top (IDEAS.md Batch I2 P1.1, P1.2, P3.1, reviewed 2026-12-11).

## What Changes

- Charts that leave films out say how many they stand on, in a line under the title: "Based on 919
  of 1,989 movies with known revenue". The line is hidden when nothing is left out. It also appears
  in the exported PNG and in the data table caption.
- Average charts show each bar's or point's sample size: in the tooltip ("12 films") and as a
  "Films" column in the data table and its CSV.
- Person rating rankings ("Highest Rated Directors", "Highest Rated Actors & Actresses") average only
  films with enough votes: the same 50-vote rule as the Dashboard's Top Rated and the Top 10
  Explorer, dropped under the same condition (fewer than 10 such films). They keep the 2-film minimum.
- Category average rankings ("Average Vote by Genre", "Average Vote by Language", "Average Box Office
  Revenue by Genre") need at least 5 films with a known value per category. That minimum is dropped
  when fewer than 3 categories meet it, for small catalogues and narrow scopes. Categories still
  count every rated film regardless of votes, so regional cinema with few TMDB votes stays visible.
  The coverage line says when categories were left out.
- Ordered-axis averages (by year, runtime length and decade) get no minimum. Each point shows its n
  instead.
- Each tab's figures are computed by pure, unit-tested functions; the tab components only render.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `analytics-drilldown`: new requirements: Stats charts state their coverage; average charts show
  sample sizes; category average rankings need enough films.
- `accessible-ui`: the "highest rated" vote rule also covers the Stats person rankings.

## Impact

- New pure modules `src/utils/peopleFigures.ts`, `ratingsFigures.ts`, `runtimeFigures.ts`,
  `boxOfficeFigures.ts` (+ `tests/unit/*Figures.test.ts`). New helpers in `statsHelpers.ts`
  (`MIN_CATEGORY_FILMS`, `qualifyingCategories`, a coverage helper), unit-tested.
- `src/components/StatsTabs/ChartBlock.tsx`: optional `coverage` prop (line under the title, PNG
  band, table caption).
- `HorizontalBarChart`, `BarChart`, `LineChart`: optional per-element `extras` (tooltip lines + data
  table columns). `Charts/chartTable.ts` `tableFromChartData` takes them (unit-tested).
- `PeopleTab`, `RatingsTab`, `RuntimeTab`, `BoxOfficeTab` render from the figure modules.
- No server, address or bundle-budget change. E2E: a few title/table expectations, new coverage and
  ranking tests.
