## Why

`server/app.ts` is 760 lines: one `createApp()` closure holds the CSV store (load, fingerprint, op queue, append, rewrite), the catalogue routes, the TMDB routes and static hosting. Five more server changes are queued (`import-keywords-parity`, `catalogue-safety-net`, `catalogue-maintenance-ops`, `tmdb-search-and-images`, `server-access-control`), and most of them touch the store or the routes. Splitting it first gives them one place to change and lets the store be tested without HTTP.

## What Changes

- Extract the catalogue store into `server/catalogueStore.ts` (`createCatalogueStore({ csvPath, fsHooks, logger, onBeforeLoad })`): load/reload, fingerprint, `enqueue`, `reloadIfChanged`, `reloadForRead`, append, rewrite, `markWritten`, `drain`, the readiness/`loadError` state and the ETag version.
- Move routes into `server/routes/catalogue.ts` (list, get-by-id, delete) and `server/routes/tmdb.ts` (search, import), and the SPA static block plus fallback into `server/hosting.ts`.
- `server/app.ts` keeps only the middleware wiring, the readiness middleware, the JSON 404, the error middleware and the `createApp()` signature and return value (`{ app, ready, drain }` unchanged).
- Add an internal `id → row` index (`Map`), rebuilt on every load and write, used by get-by-id, delete, the import duplicate check and search's `alreadyImported`. Behaviour is unchanged; lookups go from O(n) to O(1), and search goes from O(20·n) to O(20).
- Replace the copied `!id || id.length > 32` checks with one `router.param('id', …)` validator (same `400 "Invalid movie id"`).
- No API, response, status code or file-format change. Existing server tests must pass unchanged, except for imports of moved helpers.

## Capabilities

### New Capabilities
(none — pure refactor)

### Modified Capabilities
(none — no requirement changes; `skip_specs: true`)

## Impact

- Code: `server/app.ts` (shrinks), new `server/catalogueStore.ts`, `server/routes/catalogue.ts`, `server/routes/tmdb.ts`, `server/hosting.ts`; `server/tsconfig.json` `include` gains the new files (or `build:server` won't emit them).
- Tests: `server/__tests__/*` keep using `createApp()`. A new `catalogueStore.test.ts` covers the store directly.
- Docs: CLAUDE.md Architecture paragraphs that name `app.ts` for store/route code.
- Ordering: land this **first**. The other queued server changes assume the new file layout (rebase any that land earlier).
