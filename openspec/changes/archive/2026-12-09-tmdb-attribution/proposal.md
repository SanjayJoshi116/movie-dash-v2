## Why

Every movie the app shows (posters, details, search results, refreshed values) comes from TMDB's API, and TMDB's API terms ask applications that use it to credit TMDB with the notice "This product uses the TMDB API but is not endorsed or certified by TMDB". Today only the README carries that notice; the app itself credits TMDB nowhere.

IDEAS.md Batch D P3.6, trimmed on review 2026-12-09 from an About/diagnostics panel to the attribution alone.

## What Changes

- The Add Movie dialog, where the app searches and imports from TMDB, shows the notice in its footer beside the Close button, with "TMDB" linking to themoviedb.org (opens in a new tab, `rel="noopener noreferrer"`).
- Text only, no TMDB logo file: no new asset, nothing to keep up to date with TMDB's brand files, and the production CSP (`img-src`) needs no change.
- Not included (dropped on review): version/build/health diagnostics, a "What's new" view, a permanent footer on every page.

## Capabilities

### New Capabilities
(none)

### Modified Capabilities
- `movie-import-search`: the import dialog credits TMDB as the data source.

## Impact

- Client: `src/components/AddMovieModal.tsx` (footer). It is lazy-loaded with Movies, so the landing route is unaffected.
- Tests: one e2e assertion in the Movies Add & Delete suite (`tests/app.spec.ts`).
- Docs: CLAUDE.md (AddMovieModal paragraph), README (the TMDB section can say the app shows the notice too), IDEAS.md Batch D P3.6.
