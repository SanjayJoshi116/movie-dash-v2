## Why

The Dashboard reports on the catalogue but offers no way in from it (`IDEAS.md` Batch F P3.1, P3.2,
reviewed 2026-12-10). "What did I add lately?" has no answer on the page: Recent Releases sorts by
release date, and a film imported today from 1994 never shows. And a 2,000-film catalogue invites
"what should I watch?", which today means scrolling the Movies table.

Both are now cheap: the catalogue file is append-only in add order (imports append, rewrites keep
the order), every import since 0.14.0 writes `Date Added`, and the Highlights cards and the details
drawer already exist.

## What Changes

- **Last Added highlight** (P3.1): a fourth Highlights card showing the catalogue's last row (the
  most recent addition), with its `Date Added` date as the detail when the row has one, else
  "Latest in catalogue". Click opens the details drawer like the other highlights.
- **"Pick something to watch"** (P3.2): a button in the Highlights section header that opens the
  details drawer on a random well-rated, already released film (Top Rated's vote-count rule, vote
  7 or more). Pressing it again picks another film. Hidden when no film qualifies.
- Not included: a genre filter for the pick (would put a Select on the landing route), "On this day",
  a collection-growth chart (old rows have no `Date Added`).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `dashboard-layout`: adds the Last Added highlight and the random pick.

## Impact

- `src/pages/Dashboard.tsx` (Highlights row becomes four cards), `src/utils/dashboardData.ts` and
  its unit tests.
- **Depends on `dashboard-honest-highlights`** (it creates `dashboardData.ts` and the "released"
  rule); apply after it.
- `tests/app.spec.ts` Dashboard suite: new tests; the four-card row at phone/tablet widths.
- No server, data-format or bundle change (no new antd component on the landing route).
