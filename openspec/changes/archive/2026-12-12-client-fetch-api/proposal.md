## Why

The browser uses axios in six files (`MoviesContext`, `moviesLoad`, `httpError`, `AddMovieModal`, `MovieDrawer`, `Movies`), so axios sits in the landing chunk. It is about 13 kB gzip of the 333 kB landing JavaScript, and every first visit pays for it. The reason for axios is server-side only: undici's TLS resets behind AV/proxy HTTPS inspection on Windows affect the server's outbound TMDB calls. The browser's own `fetch` does everything the client needs (IDEAS.md Batch N P2.2; proposed now by user choice, 2026-12-12).

## What Changes

- New `src/utils/api.ts`, a small typed layer over `fetch`:
  - `getJson<T>(url, { params?, signal? })` returns `{ data, etag }` (query params with `undefined` values left out, like axios);
  - `postJson<T>(url, body, { signal? })`;
  - `deleteJson<T>(url)`.
  
  A non-2xx answer throws `ApiRequestError` with `kind: 'http'`, `status`, the parsed JSON body (or none) and a message. A network failure throws `kind: 'network'` and an abort throws `kind: 'aborted'`. Reply types come from `src/types/api.ts`.
- `httpError.ts` (`serverErrorMessage`, `hasStatus`, plus `isAborted`) and `moviesLoad.classifyLoadError` switch on `ApiRequestError` instead of `axios.isAxiosError`/`isCancel`. The same classification holds:
  - no response, 502, 504, or a 500 without text → unreachable;
  - 503 → loading;
  - other statuses → the server's text;
  - a 2xx that isn't a list (or isn't JSON) → bad-response.
- The six client files use the new layer. The ETag skip keeps working: `fetch` also hands a `304` revalidation over as a `200` with the same `ETag`.
- axios stays a dependency for the server (`server/tmdb.ts`). `check:bundle` fails if axios reaches any built chunk again.
- **No visible change.** Error messages, retries, aborts and the e2e mocks and write guard are unchanged, because those are URL-based.

## Capabilities

### New Capabilities
(none)

### Modified Capabilities
- `frontend-performance`: adds a requirement that the browser bundle ships no general-purpose HTTP client library, checked by the bundle check.

## Impact

- New: `src/utils/api.ts`, `tests/unit/api.test.ts`.
- Changed: `src/utils/httpError.ts`, `src/contexts/moviesLoad.ts`, `src/contexts/MoviesContext.tsx`, `src/components/AddMovieModal.tsx`, `src/components/MovieDrawer.tsx`, `src/pages/Movies.tsx`, `tests/unit/moviesLoad.test.ts` (axios-shaped errors → `ApiRequestError`), `scripts/bundleChecks.ts` + its unit test.
- Landing JS shrinks by about 13 kB gzip; the exact number is recorded after the build.
- Server unchanged (axios stays in `server/tmdb.ts`; the server lint rules about `isAxiosError` are untouched).
