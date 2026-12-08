## 1. Store module

- [x] 1.1 Create `server/catalogueStore.ts` with the pure helpers moved from `app.ts` (`detectFileFormat`, `projectRow`, `sameFingerprint`, `normalizeStoredValue`, `toCsvLine`, `joinNames`, `renameWithRetry`, error classes, BOM constant built with `String.fromCharCode`)
- [x] 1.2 Move load/reload/fingerprint/queue/append/rewrite/markWritten state into `createCatalogueStore()` with the `tx` handle for queued ops
- [x] 1.3 Add the `id → row` index, rebuilt on load and after every committed write; expose `get`/`has`
- [x] 1.4 Move `bootId`/`catalogueVersion` into the store and expose `etag()`
- [x] 1.5 Run `grep -n uFEFF server/catalogueStore.ts server/app.ts` and confirm the escape text is intact

## 2. Routes and hosting

- [x] 2.1 Create `server/routes/catalogue.ts` (list, get-by-id, delete) using the store and `router.param('id')`
- [x] 2.2 Create `server/routes/tmdb.ts` (search, import, `inFlightImports`), using `store.has()` for `alreadyImported`
- [x] 2.3 Create `server/hosting.ts` (static + SPA fallback) from the `staticDir` block
- [x] 2.4 Reduce `server/app.ts` to wiring: middleware, readiness, routers, JSON 404, hosting, error middleware; keep the `createApp` signature and the `{ app, ready, drain }` return; re-export `joinNames`

## 3. Build, tests, docs

- [x] 3.1 Add the new files to `server/tsconfig.json` `include`; confirm `npm run type-check:server` and `npm run build:server` succeed
- [x] 3.2 Add `server/__tests__/catalogueStore.test.ts` covering load, append, rewrite, index rebuild and queue serialization without HTTP
- [x] 3.3 Update test imports of moved helpers only; no assertion changes
- [x] 3.4 Update CLAUDE.md Architecture (file layout, where store/route code lives)
- [x] 3.5 Run lint and the server tests (when the user allows test runs)
