## Why

When the API server isn't running, the app says "Request failed with status code 502" and nothing else. Checked 2026-12-09: with Vite up and Express down, Vite's `/api` proxy answers `502 Bad Gateway` with an empty body. That also means the one automatic first-load retry (gated on `503`) never fires for the case it was written for: `npm run dev` opening the page before Express listens. Separately, without Batch A's dropped live updates, a tab left open never sees a hand edit or an Excel save of the catalogue file until the user reloads.

IDEAS.md Batch E P1.1 + P1.2 (merged), P2.4 (with P1.3's ETag check), the load-reducer half of P2.6 and P3.5 (reviewed 2026-12-09).

## What Changes

- Load failures are classified as **unreachable** (no response, a proxy `502`/`504`, or a `500` with no error text), **server error** (the server's `{ error }` text, as today) or **bad response** (a `200` that isn't a list, as today).
- First load: an unreachable server or a `503` is retried automatically with a short backoff (about 7 s in all) while the skeleton stays up; a server error with text still fails at once. Replaces the single `503` retry.
- An unreachable server is reported as "Can't reach the catalogue server. Is it running?" with the start commands, on the first-load error and on a failed background refresh.
- When the tab becomes visible again and the last load is over a minute old, the catalogue is re-checked in the background. The check is silent (no spinner, no error banner); when the server reports the catalogue unchanged, nothing on screen recomputes.
- The load/refresh state transitions become a pure function with unit tests.
- Tidy-up: one hook name (`useMovies`) for the catalogue context.

## Capabilities

### New Capabilities
(none)

### Modified Capabilities
- `accessible-ui`: "Load failures explain the cause" — unreachable-server wording, retry with backoff for an unreachable server or `503` instead of one `503` retry.
- `movie-browsing`: new requirement — the catalogue is re-checked when the tab returns, silently, without disturbing what's on screen.

## Impact

- Client: `src/contexts/MoviesContext.tsx` (classifier, backoff, visibility re-check, ETag compare), new pure module for the load state (e.g. `src/contexts/moviesLoad.ts`), `src/components/LoadingError.tsx` / `TopBar.tsx` (wording only), `src/hooks/useMovies.ts` + `App.tsx` (one hook name).
- Tests: new `tests/unit/moviesLoad.test.ts`; e2e for the unreachable message, the backoff retry and the visibility re-check (`tests/app.spec.ts`, mocked `/api/movies`).
- Server: none (the weak `ETag` + `no-cache` on `/api/movies` already exist).
- Docs: CLAUDE.md (`MoviesContext` paragraph), IDEAS.md Batch E status.
- Independent of the other Batch E changes; Batch N P1.2 (drop axios) would adapt the classifier if it lands later.
