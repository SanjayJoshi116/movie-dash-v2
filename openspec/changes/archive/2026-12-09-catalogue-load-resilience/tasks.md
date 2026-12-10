## 1. Load decisions

- [x] 1.1 `src/contexts/moviesLoad.ts`: `classifyLoadError`, `firstLoadRetryDelay` (`FIRST_LOAD_RETRY_DELAYS` 500/1000/2000/4000), `UNREACHABLE_MESSAGE` (design 1)
- [x] 1.2 `tests/unit/moviesLoad.test.ts`: classification table (no response, cancel excluded, 502/504, empty-body 500, 500 with text, 503, 404 with text, non-list), retry delays per kind and attempt, `null` after the last delay

## 2. MoviesContext

- [x] 2.1 First load: replace the single `503` retry with `firstLoadRetryDelay` (attempt counter in a ref, reset on success); compose `error`/`refreshError` from the classification
- [x] 2.2 ETag: store the last `etag` header; on an equal one skip `setMovies` but clear `refreshing` and settle (design 4)
- [x] 2.3 Request mode ref (`first`/`refresh`/`check`); `check` sets no `refreshing`/`refreshError` and has no waiters; `refetch()` during a check switches to `refresh` (design 3)
- [x] 2.4 `visibilitychange` effect with `RECHECK_AFTER_MS` (60 s) and `lastLoadAt` (set on success and on a failed check); no check while loading or before the first success (design 5)
- [x] 2.5 `App.tsx` imports `useMovies` from `src/hooks/useMovies.ts`; no other import of `useMoviesContext` (design 6)

## 3. e2e (`tests/app.spec.ts`, mocked `/api/movies`)

- [x] 3.1 502 empty body for ~2 s, then rows → catalogue shows, no error (scenario "Server starts a moment after the page")
- [x] 3.2 Always 502 empty body → after the retries the error names the server and `npm run dev`/`npm start` (waits out the real 7.5 s backoff: a fake clock can't step timers that are only scheduled after each network reply)
- [x] 3.3 Rename/adjust the existing "first-load 503 is retried once" test to the new backoff
- [x] 3.4 After the first load, a refetch (add/delete mock) answered with 502 → TopBar hint says the server can't be reached; data stays
- [x] 3.5 Visibility re-check: fake `document.visibilityState` + dispatch `visibilitychange`, advance the clock past 60 s → one new request, a new row appears, sort/page kept, no `role="status"` refreshing text; within 60 s → no request; a failing check → no refresh-failure button

## 4. Docs and verification

- [x] 4.1 CLAUDE.md: `MoviesContext` paragraph (classification, backoff, unreachable message, visibility re-check, ETag skip, one hook name); IDEAS.md Batch E P1.1/P1.2/P2.4/P2.6 (reducer half)/P3.5 status
- [x] 4.2 `npm run lint`, `npm run type-check`, `npm run test:unit`, `npm run test:e2e` (when the user allows test runs) — ✅ CI green on 6804e8d (2026-12-09)
