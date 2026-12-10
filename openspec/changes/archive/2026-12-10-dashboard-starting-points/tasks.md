## 1. Pure helpers (after `dashboard-honest-highlights`)

- [x] 1.1 `src/utils/dashboardData.ts`: `lastAdded(movies)`, `addedDate(movie)` (first 10 chars of a `YYYY-MM-DD…` `Date Added` → DD-MM-YYYY, else `null`), `PICK_MIN_VOTE = 7`, `pickPool(movies, today)` and `pickToWatch(pool, random, excludeId?)`
- [x] 1.2 `tests/unit/dashboardData.test.ts`: last row wins; `Date Added` present / blank / malformed / missing key; pool honours `ratingPool`, vote ≥ 7 and the released rule (undated allowed, future excluded); empty pool → `null`; `excludeId` changes the pick when two or more qualify, not when one does; seeded `random`

## 2. Dashboard page

- [x] 2.1 `src/pages/Dashboard.tsx`: Last Added `HighlightCard` (`PlusCircleOutlined`, detail `addedDate` or "Latest in catalogue"), Highlights columns `xs=24 sm=12 lg=6`
- [x] 2.2 Highlights `DashboardSection` `action`: "Pick something to watch" `Button`, shown only when the pool is non-empty, opening `openMovie(pickToWatch(...))` and remembering the last pick's id

## 3. Tests and docs

- [x] 3.1 `tests/app.spec.ts` Dashboard: Last Added shows the last mocked row with its date / "Latest in catalogue" and opens the drawer; the pick opens the only qualifying film; with two qualifying films two presses open different films; no qualifying film (and only a future-dated one) → no button
- [x] 3.2 CLAUDE.md Dashboard paragraph; `IDEAS.md` Batch F P3.1/P3.2 and `BUG_BACKLOG.md` notes; CHANGELOG entry
- [x] 3.3 Narrowed runs (wait for the go-ahead): `npx tsx --test tests/unit/dashboardData.test.ts`, `npx eslint` on the changed files, `npm run type-check`, `npx playwright test --grep "Dashboard|Mobile"`, `npm run build && npm run check:bundle`
