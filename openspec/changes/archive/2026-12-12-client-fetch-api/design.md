## Context

Client calls today:
- `axios.get` with `params` and `signal`: the catalogue load and the TMDB search;
- `axios.post`: import, refresh, bulk delete, restore;
- `axios.delete`: delete one movie;
- `axios.isCancel`: the load and the search;
- `axios.isAxiosError`: `httpError.ts` and `moviesLoad.ts`.

`tests/unit/moviesLoad.test.ts` builds `AxiosError`s. e2e mocks routes by URL (`page.route`), and the write guard aborts non-GET `/api` requests at the context level, so the request library doesn't matter to e2e. The bundle check reads `dist/.vite/chunks.json` (chunk → module ids).

## Goals / Non-Goals

**Goals:** the same behaviour and messages, a smaller landing chunk, one typed error shape for all client requests.

**Non-Goals:** retries or timeouts in the client (none today), interceptors, changing the server's HTTP client, changing request URLs or bodies.

## Decisions

- **One error class, not result objects.** `ApiRequestError extends Error { kind: 'http' | 'network' | 'aborted'; status?: number; body?: unknown }`. Callers keep their `try/catch`, so each call site changes only its helper. Alternative considered: return `{ ok, data } | { ok: false, error }`. Rejected: it rewrites every caller's control flow for no behaviour gain.
- **Classifying a failure:**
  - `fetch` rejects with `AbortError` → `aborted`; any other rejection → `network`;
  - `!res.ok` → `http`, with the body parsed as JSON when possible (else `undefined`) and the message `Request failed with status code <n>` (axios's wording, so the fallback text is unchanged); no answer is `Network Error`.
- **A 2xx body that isn't JSON** (a proxy's HTML page) resolves with `data` = the raw text, as axios did. `MoviesContext`'s existing `Array.isArray` check then reports bad-response. No new rule is needed.
- **Query params:** `new URLSearchParams` built from entries whose value is not `undefined`; numbers are stringified. This matches axios's handling of `year`/`personId` today.
- **ETag:** `res.headers.get('etag')`. Behaviour is unchanged because the browser maps a 304 to a 200 with the cached body and headers.
- **Bundle guard:** a `FORBIDDEN_MODULES` list (`/node_modules[\/]axios[\/]/`) checked against every chunk's module ids in `chunks.json`, reported with the chunk name. It is unit-tested in `bundleChecks.test.ts`. It fails the build check, like the landing denylist does.

## Risks / Trade-offs

- [Subtle difference in error text] → `moviesLoad.test.ts` keeps its cases (no response, 502 empty, 500 without text, 503 with text, 404 with text, other) on `ApiRequestError`. The e2e error-text tests (Edge Cases, Add Movie errors) run in the narrowed set.
- [An abort is reported as a failure] → `isAborted(err)` is the one check, used where `axios.isCancel` was. The search-replace and drawer-switch e2e tests cover it.
- [Content-Type on POST] → `postJson` sets `Content-Type: application/json`. Express's `express.json()` needs it, and axios set it implicitly.
