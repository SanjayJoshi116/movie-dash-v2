## Context

After `dashboard-honest-highlights`, `src/utils/dashboardData.ts` holds `computeDashboard(movies,
today)` and the "released by today" rule, and the Highlights row has three `HighlightCard`s (Top
Rated, Most Voted, Newest Release; `xs=24 sm=12 lg=8`). `DashboardSection` takes an `action` node
(Trends uses it for "Full analytics").

Catalogue order: the server serves rows in file order (`store.list()`); imports and Undo restores
append; delete, bulk delete and refresh rewrite in the same order. `Date Added` is written by the
import route as local `YYYY-MM-DD HH:mm` (21 of 1,989 real rows have it). It isn't a `Movie` field:
`normalizeMovie` keeps extra keys as they come, so it's readable but untyped.

## Goals / Non-Goals

**Goals:**
- Last Added and the random pick as pure functions next to `computeDashboard`, unit-tested.
- No new antd component on the landing route, no server change.

**Non-Goals:**
- A genre filter for the pick, "On this day", a collection-growth chart, sorting Movies by date added.
- Adding `Date Added` to `Movie`/`CATALOGUE_COLUMNS` (that would move it into the export's fixed
  columns and the compile-time column check for one display string).

## Decisions

**1. Last Added = the last row.** `lastAdded(movies)` → `movies[movies.length - 1] ?? null`.
Ordering by `Date Added` was rejected: most rows have none, and file order already is add order.
Known quirks, accepted: an Undo restore re-appends a row, so it shows as Last Added (with its
original date); a hand edit that reorders the file changes the answer.

**2. Reading `Date Added`.** A small accessor `addedDate(movie)` in `dashboardData.ts` reads
`(movie as Record<string, unknown>)['Date Added']`, takes a string's first 10 characters when they
match `YYYY-MM-DD`, and returns `formatDateDDMMYYYY` of that, else `null` → "Latest in catalogue".
No `Date.parse`: Safari doesn't parse the space-separated form, and only the day is shown.

**3. Four highlight cards.** `xs=24 sm=12 lg=6`: two per row on tablets, four on desktop, one on
phones. Order: Top Rated, Most Voted, Newest Release, Last Added. Icon `PlusCircleOutlined`.

**4. `pickPool(movies, today)` + `pickToWatch(pool, random = Math.random, excludeId?)`.** Pool: `ratingPool(movies).pool`
filtered to vote ≥ 7 (`PICK_MIN_VOTE`) and not dated after today (the same `isReleased` helper as
Newest; an undated film is allowed). `pickToWatch` returns `null` for an empty pool. `excludeId` (the previous pick's
id) is removed when the pool has more than one film, so a second press always changes the film.
The page computes the pool once per catalogue (for the button's visibility) and calls the picker on
press; the unit test passes a seeded `random`.
- *Alternative: rotate through a shuffled list.* Avoids repeats for longer, but needs state that
  must reset when the catalogue changes; "different from the last one" is enough here.

**5. The button** is an antd `Button` (already on landing) with `ThunderboltOutlined`
icon, label "Pick something to watch", in the Highlights `DashboardSection` `action`. It calls the
existing `openMovie`, so the lazy drawer, its failure alert and retry work unchanged.

## Risks / Trade-offs

- [Four cards narrow each name at `lg` (≈ 1/4 width)] → Names already ellipsize; check at 992 px
  and 1200 px in e2e/screens.
- [Random behaviour in e2e] → e2e mocks rows so exactly one film qualifies (deterministic), plus a
  two-film case asserting the second press differs.
- [Last Added after an Undo] → Accepted (decision 1); the date shown is still the original one.
