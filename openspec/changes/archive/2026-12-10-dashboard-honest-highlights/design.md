## Context

`Dashboard.tsx` (452 lines) computes `stats`, `highlights`, `yearTrendData`, `genreDoughnutData`,
`ratingBucketData` and `recentMovies` in six `useMemo`s, reading numbers through `movieNumbers()`.
`releaseTime` is `Date.parse(Release Date)`: a `YYYY-MM-DD` value parses as UTC midnight. The Total
Box Office card navigates with `navigate('/stats', { state: { tab: 'boxoffice' } })`; `Stats.tsx`
validates `location.state.tab` against `TAB_KEYS` and writes `?tab=`. A bare `/movies` restores the
session's saved filters (`filters-in-url`), so it isn't a reliable "all films" link.

Real catalogue (1,989 rows): no future-dated film today; top five by popularity are 2024 imports;
Interstellar has the most votes (36,110).

## Goals / Non-Goals

**Goals:**
- One pure, unit-tested function for every Dashboard figure, with today's date as an input.
- The four behaviour changes in the proposal, nothing else on the page moves.

**Non-Goals:**
- An "Upcoming" card (decided against 2026-12-10). Future films on the Movies/Stats pages.
- Moving `HighlightCard`/`MiniChartCard`/`CtaCard` to their own files (dropped in review).
- Stat value colours (`stat-value-contrast`). Recently added / random pick (`dashboard-starting-points`).

## Decisions

**1. `computeDashboard(movies, today)` in `src/utils/dashboardData.ts`.** Returns plain data:
`{ stats: { totalMovies, avgRating, avgRuntime, totalRevenue }, highlights: { topRated, mostVoted,
newest }, trend: { years: number[], counts: number[] }, genreCounts, ratingCounts, recent }`. The
page builds the Chart.js datasets (colours, labels) from it in one `useMemo` keyed on `movies`. The
genre data keeps going through `groupByField`/`topNWithOther`. Rules live there: unknown values via
`movieNumbers`, `ratingPool` for Top Rated, ties keep the first row (strict `>`), `TREND_YEARS` 10.
- *Alternative: keep the memos and test through e2e.* That's today; the future-date and tie rules
  need a fixed clock and many rows, which unit tests do cheaply.

**2. "Released" = on or before the viewer's local today.** One exported helper, `isReleased(movie, today)` (an undated film counts as released; reused by `dashboard-starting-points`): `endOfToday = Date.UTC(y, m, d)` from
`today`'s *local* year/month/day, compared with `releaseTime` (UTC midnight of the release date), so
a film dated today counts in every time zone. The page reads the date once per visit with `useState(() => new Date())` (react-hooks 7's
`purity` rule bans `new Date()` in render); a Dashboard left open past midnight keeps yesterday's cut
until it remounts, an accepted edge.
- *Alternative: compare `Release Date` strings with a local `YYYY-MM-DD`.* Equivalent for clean
  data, but bypasses `movieNumbers` (the one parser) for unpadded or odd dates.

**3. Trend end = `min(latest release year, today's year)`.** Years come from `Release Year`, as now;
a film with a later year still counts in the totals, just off the axis. If every year is in the
future the trend ends at the current year with zeros (honest: nothing released yet).

**4. Most Voted.** Highest `movieNumbers(m).voteCount` over all movies, `> 0` required (0 is a real
count but "most voted with 0 votes" says nothing). Detail `${count.toLocaleString('en-US')} votes`
("1 vote" singular), matching the app's en-US number formatting. Fire icon swaps for a
"like"/team-style icon (`LikeOutlined`), already in `@ant-design/icons`.

**5. Stat card destinations.** `navigate('/stats', { state: { tab } })` with `overview`, `ratings`,
`runtime`, `boxoffice`: the existing hand-off, so `?tab=` and Back behave as Box Office does today.
- *Alternative: Total Movies → `/movies`.* Rejected: restored session filters can show fewer films
  than the card. A reset-filters link would need a new "clear" address form for one card.

**6. Recent Releases empty text** becomes "No released movies yet", covering both no dated rows and
only future ones (one message instead of two).

## Risks / Trade-offs

- [e2e "unknown values" test dates its newest row 2030] → Move it to a past date (e.g. 2025-06-01);
  add a separate future-date test with a far-future row (2099) so it never depends on the clock.
- [Vote counts also skew to recent, popular releases] → Less than trending scores, and stable over
  time; it's the decision taken 2026-12-10.
- [`navigate` state hand-off vs. a `?tab=` link] → Same as the existing Box Office card; changing the
  mechanism is out of scope.
