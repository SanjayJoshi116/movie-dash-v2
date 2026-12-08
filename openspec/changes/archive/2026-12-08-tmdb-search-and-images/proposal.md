## Why

Add Movie's person search takes TMDB's first match: "Chris Evans" or any shared name can silently show the wrong person's films, with no way to pick another. Searching by director isn't possible, although `Director` is a first-class column. Separately, every poster loads at TMDB's `w500` size, even 40-px Dashboard thumbnails and grid cards on phones, so the app downloads several times the image bytes it needs.

## What Changes

- **Person candidates:** `GET /api/tmdb/search` with a person query returns up to 5 `people` (`id`, `name`, `knownFor` titles, `department`, `profileUrl`) alongside the results for the chosen person: the first by default, or `personId` when given.
- **Role:** a new `role=cast|director` param (default `cast`). `director` lists the person's `crew` credits with `job === "Director"`. The `actor` param keeps working as the person query (back-compatible); `person` is the new name for it.
- **Add Movie UI:** an Actor/Director toggle on the person field, and a "Showing films for <name>" line with chips for the other candidates. Clicking one re-runs the search with its `personId`.
- **Poster sizes:** a pure helper picks a TMDB size per display width (`w92`/`w154`/`w185`/`w342`/`w500`) by rewriting the stored `Poster URL`'s size segment, with a 2× `srcSet` for sharp HiDPI. Used by `PosterThumb`, `MovieCardGrid`, `MovieDrawer` and Add Movie results. URLs that aren't TMDB, or have no size segment, are used unchanged. Stored data does not change.

## Capabilities

### New Capabilities
- `movie-import-search`: how Add Movie finds candidate films by title, by person (with disambiguation), and by role.

### Modified Capabilities
- `movie-browsing`: adds a requirement that posters load at a size suited to how they are displayed.

## Impact

- Server: TMDB search route (people list, `personId`, `role`). `/search/person` and `/person/:id/movie_credits` cover both roles, so no new TMDB endpoints.
- Client: `AddMovieModal.tsx`, new `src/utils/posterSize.ts`, `PosterThumb.tsx`, `MovieCardGrid.tsx`, `MovieDrawer.tsx`.
- No CSV format change; the CSP `img-src` already allows `image.tmdb.org`.
- Depends on `split-catalogue-store`.
