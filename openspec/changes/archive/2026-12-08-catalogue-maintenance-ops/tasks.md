## 1. Store and helpers

- [x] 1.1 Add a small bounded-concurrency helper (4) for TMDB fetches
- [x] 1.2 Ensure `buildImportRow(movieId, details)` exists and is exported (extract it if `import-keywords-parity` hasn't landed)

## 2. Routes

- [x] 2.1 `POST /api/movies/refresh` (1–50 ids): fetch outside the queue, merge (non-empty wins, other columns kept), one rewrite with the CatalogueChanged retry, per-id statuses
- [x] 2.2 `POST /api/movies/bulk-delete` (1–200 ids): one rewrite, `{ deleted, missing }`; trash hook if present

## 3. UI

- [x] 3.1 Table `rowSelection` keyed by `Movie ID` in `Movies.tsx`; cleared on filter change and after actions
- [x] 3.2 Toolbar "Refresh from TMDB (n)" and "Delete (n)" (Popconfirm) with a per-movie results `Alert`
- [x] 3.3 "Refresh from TMDB" button in `MovieDrawer.tsx`

## 4. Tests and docs

- [x] 4.1 Server tests: refresh merge rules and single rewrite, partial failure, caps 400, bulk delete incl. repeated and missing ids, refresh concurrency ≤4 (stub counts in-flight), CatalogueChanged retry
- [x] 4.2 E2E (all mutations mocked via `page.route`): select rows → delete/refresh calls the right route with the ids; drawer refresh updates values
- [x] 4.3 Update CLAUDE.md (new routes, selection in MovieTable)
- [x] 4.4 Run lint and tests (when the user allows test runs)
