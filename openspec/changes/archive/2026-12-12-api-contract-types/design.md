## Context

`server/tsconfig.json` already compiles `../src/types/movie.ts`, `../src/utils/csvEscape.ts` and
`../src/utils/tmdbLink.ts` into the server, so a types-only `src/types/api.ts` is in reach of both
sides without a package. Routes are Express 5 `Router` factories; Express's `Response<ResBody>`
generic types `res.json(body)`. `server/routes/tmdb.ts` already exports `PersonCandidate` and
`RefreshStatus`; `toResult()` builds the search item. `buildImportRow(movieId, details)` in
`server/tmdbRow.ts` reads leniently; `TMDB_APPEND` is the one append list.

## Goals / Non-Goals

**Goals:** one declaration per reply shape, enforced at compile time on both sides; one real TMDB
response under test.

**Non-Goals:** runtime validation of replies in the client (the server is the only producer; types
suffice); OpenAPI/JSON Schema; recording search or person endpoints (import is where lenient parsing
hides changes); running the recorder in CI.

## Decisions

1. **Types only in `src/types/api.ts`, server imports them.** Server-owned definitions
   (`PersonCandidate`, `RefreshStatus` in `routes/tmdb.ts`) move there and the route file
   re-imports. *Alternative:* server exports, client imports from `server/` — the client's
   `tsconfig` doesn't include `server/`, and the landing bundle must never pull server code.
2. **Type the response, not the handler.** `router.get('/api/tmdb/search', async (req,
   res: Response<SearchResponse | ApiError>) => …)`; `toResult()` returns `SearchResult`. That makes
   a missing or misspelled field a compile error where the reply is built. Optional fields stay
   optional (omitted when empty, as `tmdb-search-results` specifies).
3. **Tests use the shared types for `request<T>()`**, replacing local copies, so a test can't keep
   asserting an old field name that the type no longer has.
4. **Recording is manual and trimmed.** The script reuses `createTmdbClient` (axios, retries) and
   `TMDB_APPEND`, loads `.env` with `process.loadEnvFile`, takes a film id argument (default one that
   has every extended column: IMDb id, collection, tagline, writer, composer, a YouTube trailer, an IN
   or US certification and IN streaming), and refuses to write if any of those parts is empty, so the
   fixture always exercises every column. It strips `api_key`-bearing fields (none are in the body;
   checked anyway) and caps `credits.cast` to 10, `keywords` to 10, `videos` to 5.
5. **The fixture test** asserts: every `NEW_FILE_COLUMNS` column except `Date Added` (import adds it)
   is non-empty in `buildImportRow(id, fixture)`, names are joined by the `joinNames` rule, and the
   trailer URL is the allow-listed YouTube form. When TMDB changes a field, re-recording and seeing
   this test fail is the signal.

## Risks / Trade-offs

- [Typing every handler touches many lines] → mechanical, checked by `type-check:server`; no logic
  edits in the same change.
- [The recorded film's data changes upstream] → the fixture is a snapshot; re-record only on purpose.
- [JSON fixture line endings] → parsed, so `core.autocrlf` doesn't matter (unlike CSV fixtures).
- [Committing an API key by accident] → the script never writes the request URL or headers; the
  test also asserts the fixture text contains no `api_key`.
