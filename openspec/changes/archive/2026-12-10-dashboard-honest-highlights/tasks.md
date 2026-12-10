## 1. Pure model

- [x] 1.1 `src/utils/dashboardData.ts`: `computeDashboard(movies, today)` returning stats, highlights (`topRated`, `mostVoted`, `newest`), trend years/counts, genre counts, rating bucket counts and recent releases, per design.md decisions 1–4
- [x] 1.2 `tests/unit/dashboardData.test.ts`: unknown values (revenue ≤ 0, vote 0, runtime 0), Top Rated via `ratingPool`, Most Voted (highest count, tie keeps first, all 0 → null), a film dated today counts, future films excluded from newest/recent but counted in `totalMovies`, trend ends at the current year when later years exist, all-future dates, empty catalogue

## 2. Dashboard page

- [x] 2.1 `src/pages/Dashboard.tsx`: replace the six memos with one `computeDashboard(movies, today)` memo (`today` read once via `useState(() => new Date())`) and build the chart datasets from its result (colours and click handlers unchanged)
- [x] 2.2 Highlights: "Most Voted" card (`LikeOutlined`, detail "36,110 votes" / "1 vote") in place of Most Popular
- [x] 2.3 Stat cards: Total Movies → `tab: 'overview'`, Average Rating → `tab: 'ratings'`, Average Runtime → `tab: 'runtime'`, via the existing `navigate('/stats', { state: { tab } })` hand-off
- [x] 2.4 Recent Releases empty text "No released movies yet"

## 3. Tests

- [x] 3.1 `tests/app.spec.ts` Dashboard: highlight label test expects "Most Voted"; the "unknown values" test's newest row moves to a past date; the empty Recent Releases test expects the new text
- [x] 3.2 New e2e: each of the three newly clickable stat cards (click and Enter) lands on its `?tab=`; with mocked rows including a 2099-dated film, Newest Release and Recent Releases don't show it and Total Movies counts it; Most Voted shows the highest vote count from mocked rows

## 4. Docs

- [x] 4.1 CLAUDE.md: Dashboard paragraph (`computeDashboard`, released-only highlights and trend end, Most Voted, every stat card navigates) and the antd notes' "No dated releases" mention; spec sync happens at archive
- [x] 4.2 `IDEAS.md` Batch F P1.2/P1.3/P2.2/P2.3 and `BUG_BACKLOG.md`: note the change; CHANGELOG entry
- [x] 4.3 Narrowed runs (wait for the go-ahead): `npx tsx --test tests/unit/dashboardData.test.ts`, `npx eslint` on the changed files, `npm run type-check`, `npx playwright test --grep "Dashboard"`, `npm run build && npm run check:bundle` (landing route changed)
