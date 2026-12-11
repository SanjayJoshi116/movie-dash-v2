## Context

The four tabs build their datasets inline in `useMemo`, from `averagesBy` / `topAverages` /
`groupByField` (`statsHelpers.ts`) and `movieNumbers()`. `PeopleTab` ranks people with
`MIN_FILMS = 2` rated films and no vote rule; `ratingPool()` (≥ `MIN_VOTES_FOR_RATING` 50 votes,
dropped below `MIN_QUALIFYING_FOR_CUTOFF` 10 qualifying films) is used only by the Dashboard and
`topNMetrics`. `ChartBlock` already draws a title + scope band on PNG export and a captioned
data table from what the wrapper reports (`useReportChartTable` → `tableFromChartData`). The
Overview and Explore tabs already have pure figure modules (`overviewFigures.ts`, `heatmap.ts`,
`topNMetrics.ts`). See proposal.md for why.

Real-catalogue numbers behind the rule (1,989 rows): 1,685 rated, 629 of them with < 50 votes
(average 5.93 vs 6.78); Kannada 265 rated, 5 with ≥ 50 votes; Bayesian averaging over film count
(m = 3) leaves the 1-vote director at #1 (8.25), which is why it was rejected.

## Goals / Non-Goals

**Goals:**
- One rule per kind of average, written once and unit-tested; tabs only render.
- Coverage and n come from the same computation as the plotted values, so they can't disagree.

**Non-Goals:**
- Clicks on film charts, the scatter's log axis, new charts and the tab regroup (`stats-film-clicks`,
  `stats-tabs-regroup`, which build on these modules).
- Coverage lines on Overview and Explore (their figures already say "—" for unknowns; out of
  Batch I2's scope).
- A scaling minimum (e.g. 1% of the scope). The fixed 5 with the 3-category fallback covers
  the narrow scope case (IDEAS.md open question, settled here).

## Decisions

**1. Figure modules per tab.** `src/utils/peopleFigures.ts`, `ratingsFigures.ts`,
`runtimeFigures.ts`, `boxOfficeFigures.ts`. Each exports `xxxFigures(movies)` → one entry per chart:
`{ labels: string[]; values: (number | null)[]; counts?: number[]; coverage: Coverage | null }`
(plus `points` for the scatter). Colours, `ChartData` shape and click handlers stay in the tab,
because they're presentation. Alternative: one `statsTabFigures.ts`. It was rejected because the
regroup moves charts between tabs, and a file per tab keeps each diff local.

**2. Coverage.** `interface Coverage { known: number; total: number; what: string; note?: string }`.
A helper `coverage(movies, isKnown, what)` returns `null` when `known === total`. Text:
`Based on ${known} of ${total} movies ${what}` (en-US grouping), then `note` as a second sentence.
`ChartBlock` gets `coverage?: Coverage | null`. It renders a `Typography.Text type="secondary"`
line under the title, an extra line in the PNG band (band height grows by one line) and a second
line in the table `<caption>`. The `what` strings:

| Chart | known = movies in scope that are… | what |
|---|---|---|
| Highest Rated Directors / Actors | in the rating pool and rated | `rated, with 50+ votes` (`rated` when the cutoff is dropped) |
| Vote distribution, Avg vote by genre / language / year | rated | `rated` |
| Avg vote by runtime length | rated with known runtime | `rated, with known runtime` |
| Avg runtime by decade | known runtime and year | `with known runtime and year` |
| Top 50 Longest | known runtime | `with known runtime` |
| Top 20 Gross / Avg revenue by genre | known revenue | `with known revenue` |
| Top 20 Budget | known budget | `with known budget` |
| Profit / ROI | both known (ROI: budget ≥ $100K) | `with known revenue and budget` (ROI adds `, budget $100K+`) |
| Vote scatter | vote count > 0 and rated | `rated, with votes` |

Count-only charts (top actors/directors, company, country, genre polar) leave out only blank
names. They get no coverage line, because a missing name isn't an unknown value.

**3. Sample sizes as `extras`.** `HorizontalBarChart`, `BarChart`, `LineChart` take
`extras?: readonly ChartExtra[]`, `ChartExtra = { label: string; values: readonly (number | null)[];
format?: (n: number) => string }`. The tooltip adds one line per extra after the value (`12 films`
for the default "Films" extra: `format = n => \`${n.toLocaleString('en-US')} film${n === 1 ? '' : 's'}\``),
read through `useLatest` like `formatValue`, so the options memo depends only on `hasExtras`.
`tableFromChartData(data, format, extras)` appends one column per extra. The CSV gets raw
numbers, the table shows formatted values. This is the general form of Batch J P2.2's "n in the
tooltip". `stats-tabs-regroup` reuses it for the median chart's "Mean" column.

**4. Rules.** In `statsHelpers.ts`:
- `MIN_CATEGORY_FILMS = 5`, `MIN_QUALIFYING_CATEGORIES = 3`;
  `qualifyingCategories(avgs) → { avgs, minimumApplied }`. It keeps entries with
  `count >= MIN_CATEGORY_FILMS` when at least 3 do, else it returns all of them. Used by genre
  vote, language vote and genre revenue. When `minimumApplied` and something was dropped,
  coverage `note = 'Categories with fewer than 5 films are left out.'`.
- Person rankings: `averagesBy(ratingPool(movies).pool, …)` then the existing `count >= 2`
  filter, top 15. `cutoffApplied` picks the coverage `what`. The titles stay
  "Highest Rated Directors (2+ films)" etc. (the coverage line carries the vote rule), so the
  e2e chart lookups keep working.
- Language: the top 8 by rated count is taken *after* `qualifyingCategories` (the radar stays a
  radar here; it becomes a bar in `stats-tabs-regroup`).

**5. Language averages also need the pool? No.** Categories use every rated film (proposal).
Applying the vote floor there would cut Kannada to 5 films.

## Risks / Trade-offs

- [The person rankings shrink: only 1,056 pool films] → Intended. Under a narrow scope with
  fewer than 10 pool films the cutoff drops, as for Top 10, and the coverage line says `rated`.
- [5-film minimum hides real but small genres] → The note says so, and the table / Movies
  filters still show them. The 3-category fallback keeps small scopes from going empty.
- [The PNG band grows on charts with coverage] → Only those charts. The band height is computed
  from the lines drawn.
- [The refactor moves code that e2e covers via canvas text] → Labels, titles and orders are
  unchanged except for the deliberate rule effects. Unit tests pin the figures before the tabs
  switch over.
