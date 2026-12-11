## Context

`GET /api/tmdb/search` maps TMDB `/search/movie` or person `movie_credits` items to `{ id, title, year, language, posterUrl, alreadyImported }`; both payloads also carry `overview`, `vote_average`, `vote_count`, `original_title`. `AddMovieModal` has an always-mounted `role="status"` div for the person line, an error `Alert`, and derives "Added" from the catalogue ids. TMDB calls go through `createTmdbClient` (retries, deadline, `TmdbRequestError`).

## Goals / Non-Goals

**Goals:** tell results apart, exact lookup by link, announce outcomes, jump to the imported film.

**Non-Goals:** importing straight from a link without showing the result first (one click more keeps one import path); TV shows or collections from `/find`; bulk import from a list of links.

## Decisions

1. **Server result fields**: `overview` (`oneLine`, cut at 300 characters on a word boundary + "…"), `voteAverage` (number, only when `vote_count > 0`), `originalTitle` (only when it differs, compared trimmed). Additive JSON fields; old clients ignore them.
2. **Lookup parameters**: the client sends `tmdbId=<n>` or `imdbId=tt…` instead of `query`. The server validates (`/^[1-9]\d{0,9}$/`, `/^tt\d{7,10}$/`, else 400), calls `/movie/{id}` (TMDB 404 → `results: []`) or `/find/{imdbId}` with `external_source=imdb_id` (→ `movie_results`), maps with the same function as search, and answers `{ results, lookup: 'tmdb' | 'imdb' }`. Person/year/role are ignored. Network errors → 502 as today. *Alternative:* parse links on the server from `query` — rejected: a title like "tt1234567" would silently change meaning server-side; the client knows what the user pasted.
3. **Parser** `parseTmdbLink(text)` (`src/utils/tmdbLink.ts`, pure, unit-tested): `URL`-parse when it looks like a URL (host ends with `themoviedb.org` / `imdb.com`, path `/movie/<digits>` / `/title/tt<digits>`), else a bare `^tt\d{7,10}$`; anything else → `null` (title search). A bare number is never an id.
4. **Status text**: one visually-hidden span inside the existing status div holds the latest outcome ("12 results", "No results", "Looked up by link: 1 result", "Imported X"); the person line stays visible text in the same region. The error `Alert` gets an `id`; the inputs' `aria-describedby` points at it while it's shown.
5. **View**: rendered next to "Added" as a `Button type="link"`; it calls `onClose()` and `navigate({ pathname: '/movies', search: moviesSearch(current filters, sort, id) }, { state: { movieOpened: true } })` — available only after `movie-drawer-navigation`; until then the task is skipped.

## Risks / Trade-offs

- [Longer result rows in a 440 px list] → overview clamped to two lines with CSS `-webkit-line-clamp` (no `@media`), title row unchanged.
- [`/find` may return several movie results] → take the first; TMDB maps an IMDb id to one movie in practice.
- [Mocked e2e] → the guard requires mocking every `/api/tmdb/*`; tests mock the lookup responses.
