## Why

The details drawer shows 11 of the catalogue's 30 columns. The import (`import-extended-columns`) fills Overview (1,969 of 1,989 rows), IMDb ID (1,922), Writer (1,736), Music Director (1,799), Certification (1,705), Streaming (IN) (1,561), Trailer URL (1,342), Keywords (1,276), Tagline (1,061) and Collection (628), and revenue/budget sit behind the Stats Box Office tab, yet no screen shows any of them for a single movie. The drawer is the one place to read a movie's details, so it should show what the catalogue knows (IDEAS.md Batch H P1.1, plus the drawer half of P1.3 and P3.5).

## What Changes

- The drawer shows, when non-blank: Box Office Revenue and Budget (single-movie rule: `≤ 0` or unparseable = "Unknown", not `$0`; no derived Profit/ROI), Tagline, Overview (clamped, expandable), Original Title (only when it differs from Name), Collection, Writer, Music Director, Certification, Spoken Languages, Keywords as tags, Streaming (IN).
- Outbound links: "TMDB" (numeric `Movie ID`), "IMDb" (only a `tt` + digits value) and "Trailer" (only a YouTube watch URL as the import writes it), opened in a new tab with `noopener noreferrer`. A value that doesn't match its pattern shows no link.
- Any other non-blank column the user's file carries (one that no view reads, e.g. a hand-added "Notes") appears under "Other fields", label = column name.
- Blank fields are left out; fields are grouped into a few short sections so the 480 px drawer stays readable.
- The drawer title uses the theme's text colour instead of hardcoded `#fff` / `#1e1e3f`.
- `MovieDrawer` and `FiltersDrawer` share one glass-drawer style helper instead of two copies of the same per-theme backgrounds.

## Capabilities

### New Capabilities

### Modified Capabilities
- `movie-browsing`: new requirements for the drawer showing every stored field, safe outbound links and unknown money values.

## Impact

- `src/components/MovieDrawer.tsx` (sections, links, other fields), `src/components/FiltersDrawer.tsx` (shared styles), a new `src/utils/glassDrawer.ts` (or similar), `src/types/movie.ts` (the imported extra column names, moved from `server/tmdbRow.ts`, which re-exports them), a small pure helper for the links / field list with unit tests.
- e2e: drawer tests in `tests/app.spec.ts` (mocked rows with the extra columns), the a11y scan of the drawer.
- `MovieDrawer` lazy chunk grows a little (50 kB gzip budget in `check:bundle`); no server or CSP change (links are navigations).
