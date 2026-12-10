## Context

`MoviesContext` fetches `/api/movies` in an effect keyed on `fetchKey`. A failed first load sets `error` (full-page `LoadingError`), a failed later load sets `refreshError` (TopBar retry button); the one automatic retry is for a first-load `503`. The message is `serverErrorMessage(err) ?? err.message`.

Measured 2026-12-09: Vite alone (`API_PORT` pointing at a closed port) answers `/api/movies` with `502 Bad Gateway`, `Content-Type: text/plain`, empty body (`http proxy error … ECONNREFUSED`). Under `npm start` there is no proxy: a stopped server is a network error (no response). The server's own error middleware always sends `{ error }` JSON, so a `500` without error text comes from something in between, not from Express.

`/api/movies` already sends `Cache-Control: no-cache` and a weak `ETag` (`W/"<bootId>-v<n>"`, bumped on every load/write). The browser revalidates on its own and hands a `304` to script as a cached `200`, so the `ETag` header is readable on every response.

## Goals / Non-Goals

**Goals:**
- An unreachable server reads as such, and the dev start-up race recovers by itself.
- A long-open tab picks up external edits to the catalogue file without the user reloading.
- The failure/retry decisions are unit-tested without a browser.

**Non-Goals:**
- Server-sent events or polling while the tab is visible (Batch A `live-catalogue-updates` was dropped on review).
- Structural sharing of unchanged rows by `Movie ID` (dropped with IDEAS P1.3: ~2,000 rows re-render in a frame or two).
- Moving off axios (Batch N P1.2, separate).

## Decisions

**1. Pure decision helpers, not a `useReducer` rewrite.** A new `src/contexts/moviesLoad.ts` holds:
- `classifyLoadError(err)` → `{ kind: 'unreachable' | 'loading' | 'server' | 'bad-response', message }`: no response (and not a cancel) / status `502`/`504` / status `500` with no error text → `unreachable`; `503` → `loading` (message = the server's text); any other status → `server` (server text, else axios's message); the thrown "not a list" error → `bad-response`.
- `firstLoadRetryDelay(kind, attempt)` → ms or `null`: `unreachable`/`loading` get `FIRST_LOAD_RETRY_DELAYS = [500, 1000, 2000, 4000]` (7.5 s), everything else `null`.
- `UNREACHABLE_MESSAGE` ("Can't reach the catalogue server. Is it running? Start it with `npm run dev` (development) or `npm start`.").
The context keeps its five `useState`s and calls these. Alternative considered: one `useReducer` over all load state (IDEAS P2.6). It would touch every setter and the StrictMode/abort handling for little gain; the decisions are where the bugs were, so they are what gets extracted and tested.

**2. Messages are composed in the context.** `error`/`refreshError` stay strings, so `LoadingError` and TopBar don't change shape; TopBar's tooltip already wraps `refreshError` in "Couldn't refresh the catalogue (…)". Alternative: expose the kind and let each consumer word it — more surface, two places to keep consistent.

**3. Request modes.** A ref records the mode of the load the current `fetchKey` belongs to: `first`, `refresh` (a `refetch()` call) or `check` (the visibility re-check). `check` sets neither `refreshing` nor `refreshError` and has no settle waiters. A `refetch()` while a check is in flight bumps `fetchKey` as today (aborting the check) and switches the mode to `refresh`. A check is never started while any load is in flight or before the first load succeeded.

**4. Unchanged catalogue = no `setMovies`.** On success, read `response.headers.etag`; if it equals the last one stored, skip `setMovies` (array identity kept, no memo downstream recomputes) but still clear `refreshing`/settle. Applies to every mode, not only `check` (harmless: an equal ETag means equal data). A response without an `ETag` (mocks, odd proxies) always updates. Alternative: send `If-None-Match` ourselves and treat a real `304` — needs `validateStatus` changes and fights the browser's own revalidation.

**5. Visibility trigger.** A provider effect listens to `visibilitychange`; on `visible`, if `Date.now() - lastLoadAt > RECHECK_AFTER_MS` (60 000), start a `check`. `lastLoadAt` is set on every successful load (and on a failed check, so a stopped server isn't hammered on every tab switch). Not `focus`: it fires on every click back into the window, including from DevTools.

**6. One hook name.** `App.tsx` imports `useMovies` from `src/hooks/useMovies.ts` like the six other consumers; `useMoviesContext` stays the exported implementation in the context file (the re-export needs a name), but nothing outside imports it.

## Risks / Trade-offs

- [The backoff delays a genuine "server is down" error by ~7.5 s on first load] → the skeleton is up meanwhile; the alternative (instant error during every dev start-up) is the bug being fixed.
- [A real `500` without `{ error }` from Express would be called "unreachable"] → the error middleware always sends `{ error }` and server tests cover it; only a proxy produces the empty `500`.
- [Silent check failures hide a stopped server until the next add/delete] → intended per spec; the next user action reports it.
- [The existing e2e "first-load 503 is retried once" test relies on a ~1 s retry] → with the backoff the first retry comes at 500 ms; the test's 300 ms window still passes. Its name changes to match.
