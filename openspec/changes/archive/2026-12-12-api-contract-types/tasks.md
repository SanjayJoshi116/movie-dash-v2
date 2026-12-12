## 1. Shared types

- [x] 1.1 New `src/types/api.ts`: `ApiError`, `HealthResponse`, `DeleteResponse`, `BulkDeleteResponse`, `RestoreResponse`, `RefreshStatus`, `RefreshResponse`, `SearchResult`, `PersonCandidate`, `SearchResponse` (with `people`, `personId`, `lookup`), `ImportResponse` (`Movie`); add it to `server/tsconfig.json` `include`
- [x] 1.2 Server: `routes/tmdb.ts` (search, import, refresh; `toResult(): SearchResult`; drop its own `PersonCandidate`/`RefreshStatus`), `routes/catalogue.ts` (list, get, delete, bulk delete, restore), `app.ts` health — responses typed with `Response<… | ApiError>`
- [x] 1.3 Client: `AddMovieModal.tsx`, `Movies.tsx`, `MovieDrawer.tsx` import the shared types; local copies removed
- [x] 1.4 Tests: `routes.test.ts`, `maintenance.test.ts`, `recovery.test.ts` use them in `request<T>()`

## 2. Recorded TMDB response

- [x] 2.1 `scripts/record-tmdb-details.ts` (design.md 4): `createTmdbClient` + `TMDB_APPEND`, id argument, refuses on an empty extended part, trims lists, writes `server/__tests__/fixtures/tmdb-details.json`; `npm run record:tmdb` (documented as manual)
- [x] 2.2 Record once (needs the user's `TMDB_API_KEY`; ask before running — it calls TMDB) and commit the fixture — recorded 2026-12-12 (155, The Dark Knight, 14,956 bytes; no `api_key` or key in it; `tmdbRow.test.ts` 19/19); not committed yet
- [x] 2.3 `server/__tests__/tmdbRow.test.ts`: `buildImportRow` over the fixture fills every column but `Date Added`; trailer URL allow-listed form; fixture text has no `api_key`

## 3. Records

- [x] 3.1 CLAUDE.md (API types in `src/types/api.ts`; the recorder), `IDEAS.md` Batch L P2.2/P3.1 ✅ Done, CHANGELOG

## 4. Verify

- [x] 4.1 Narrowed runs (wait for the go-ahead): `npm run type-check`, `npm run type-check:server`, `npx eslint` on the changed files, `npx tsx --test server/__tests__/routes.test.ts server/__tests__/maintenance.test.ts server/__tests__/recovery.test.ts server/__tests__/tmdbRow.test.ts`, `npm run build && npm run check:bundle` (no size change); e2e only for the touched client files: `npx playwright test --grep "Movies Add & Delete|Movie details drawer"` — done 2026-12-12 (e2e: all of app.spec.ts)
