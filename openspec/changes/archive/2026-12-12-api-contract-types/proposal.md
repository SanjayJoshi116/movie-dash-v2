## Why

The API's reply shapes are written three times: the server builds them, the client declares its own
copy (`TmdbSearchResult`, `PersonCandidate`, `TmdbSearchResponse` in `AddMovieModal.tsx`; inline
`{ results: { id; status }[] }` in `Movies.tsx` and `MovieDrawer.tsx`; `{ deleted; missing }` for
bulk delete; `RefreshStatus` and `PersonCandidate` declared on both sides), and route tests declare a
third (`routes.test.ts`'s `Result`). The search reply alone gained `overview`, `voteAverage`,
`originalTitle`, `people`, `personId` and `lookup` in 0.20–0.21. A renamed field would compile on
both sides and show "undefined" in the UI. Separately, the TMDB side of the contract is only
hand-written stubs: import reads the details response plus five appended parts leniently, so a TMDB
field change gives silently empty cells, which the stubs can't reveal (IDEAS.md Batch L P2.2, P3.1).

## What Changes

- **`src/types/api.ts`** (types only): the request/response shapes of every `/api` route the client
  calls — health, list/get movie (`Movie`), delete, bulk delete, restore, refresh (`RefreshStatus`,
  results), TMDB search (results, people, lookup), import, and the error body `{ error: string }`.
- **Server:** route handlers type their responses with them (`Response<SearchResponse | ApiError>`),
  so building a reply that doesn't match fails `type-check:server`. `api.ts` joins
  `server/tsconfig.json`'s `include` (like `src/types/movie.ts`).
- **Client:** `AddMovieModal`, `Movies`, `MovieDrawer` import the shared types and drop their copies.
- **Tests:** `routes.test.ts`, `maintenance.test.ts` and `recovery.test.ts` use the shared types for
  `request<T>()`.
- **One recorded TMDB details response:** a manual script (`scripts/record-tmdb-details.ts`, needs
  `TMDB_API_KEY`, never run in CI) fetches one film with the import's exact
  `append_to_response`, trims it (long lists capped, only the IN/US release dates and IN providers
  kept) and writes `server/__tests__/fixtures/tmdb-details.json`. A test asserts
  `buildImportRow` fills every catalogue and extended column from it.
- No behaviour change (`skip_specs`).

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

(none — types and tests only)

## Impact

- New: `src/types/api.ts`, `scripts/record-tmdb-details.ts`, `server/__tests__/fixtures/tmdb-details.json`.
- Changed: `server/routes/catalogue.ts`, `server/routes/tmdb.ts`, `server/app.ts` (health),
  `server/tsconfig.json`; `src/components/AddMovieModal.tsx`, `src/components/MovieDrawer.tsx`,
  `src/pages/Movies.tsx`; server route tests, `tmdbRow.test.ts`.
- No runtime or bundle change (types are erased).
- The fixture holds one film's public TMDB data; the app already carries TMDB's attribution.
- Docs: CLAUDE.md (where API types live; the recording script), `IDEAS.md` Batch L P2.2/P3.1, CHANGELOG.
