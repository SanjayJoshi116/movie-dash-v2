## Why

Add Movie results show only title · year · language, so remakes and same-name films ("Dune" 1984 / 2021, "Heat" in three languages) are told apart by guesswork, and when the user already has a TMDB or IMDb page open there is no way to import exactly that film. The dialog also has accessibility gaps: the Movie name input is named only by its placeholder, and neither the number of results nor a finished import is announced (IDEAS.md Batch H P2.5 and the Add Movie half of P1.3).

## What Changes

- Each result also shows TMDB's overview (two lines), its vote average (when it has votes) and the original title (when it differs from the title). The server already receives these in the search and credits payloads and passes them on (overview capped in length).
- Pasting a TMDB movie URL (`themoviedb.org/movie/603-the-matrix`), an IMDb title URL or a bare IMDb id (`tt0133093`) into the Movie name box looks up exactly that film: one result, imported as usual. Bare numbers stay a title search ("1917"). The person and year fields are ignored for such a lookup, and the dialog says it looked the film up by link.
- After an import, the "Added" tag offers "View", which closes the dialog and opens the movie's details (`/movies?movie=<id>`, from `movie-drawer-navigation`).
- Accessibility: the Movie name input gets an accessible name ("Movie name or TMDB/IMDb link"); the error alert is referenced by the inputs; the dialog's always-mounted status region announces "N results" / "No results" after a search and "Imported <title>" after an import.

## Capabilities

### New Capabilities

### Modified Capabilities
- `movie-import-search`: richer search results, lookup by TMDB/IMDb link or id, view after import.
- `accessible-ui`: Add Movie inputs named and search/import outcomes announced.

## Impact

- `server/routes/tmdb.ts` (result fields; `tmdbId`/`imdbId` lookup via `/movie/{id}` and `/find/{id}?external_source=imdb_id`), `server/__tests__` search tests (stubbed TMDB).
- `src/components/AddMovieModal.tsx` (result layout, link parsing, status text, View), a small pure parser `src/utils/tmdbLink.ts` with unit tests.
- e2e: Add Movie tests (mocked `/api/tmdb/*` routes) and the dialog's a11y scan.
- The "View" part needs `movie-drawer-navigation`; the rest is independent.
