## Context

Playwright's `webServer` list is global, not per project: every server starts for every run.
`scripts/e2e-api.mjs` spawns `server/server.ts` (via `tsx`) with `PORT` 5100, a temp `MOVIES_CSV`,
`HOST` 127.0.0.1 and `ALLOWED_HOSTS` empty. `server.ts` serves `dist/` only in production mode
(`--production` or `NODE_ENV=production`) and only if `dist/index.html` exists, otherwise it logs a
warning and serves the API alone. helmet's CSP (`CSP_DIRECTIVES` in `app.ts`) is on every response,
including static files. The Vite dev server proxies `/api` to 5100.

## Goals / Non-Goals

**Goals:** exercise CSP, static hosting, the fallback and the built chunks in a real browser, on
every CI run, without a second catalogue or server.

**Non-Goals:** running the full suite against the build (chart tests need the dev-only registry);
WebKit for the prod project; checking caching headers in the browser (`hosting.test.ts` covers
them); testing a stale-build detector.

## Decisions

1. **Reuse the e2e API process instead of a third server.** Passing `--production` to the spawned
   `server.ts` makes port 5100 serve `dist/` beside `/api`. One catalogue copy, one teardown, no
   new port. Production mode only changes static hosting and `NODE_ENV` for this process;
   the `/api` the dev-server tests use behaves the same (no route reads `NODE_ENV`). *Alternative:* a
   second API process on 5200 — rejected: it would wipe/use the same fixed temp folder
   (`movie-dash-e2e`, enforced by e2e-api.mjs) or need a second one plus teardown.
2. **`127.0.0.1` as the base URL.** The server binds IPv4 loopback only; `localhost` can resolve to
   `::1` first. `127.0.0.1` is in the default host allowlist.
3. **CSP violations through the page itself.** An init script registers a
   `securitypolicyviolation` listener that records `violatedDirective` and `blockedURI` on `window`;
   each test reads them at the end and asserts none. Init scripts are injected by the browser
   driver, so the policy doesn't block them.
4. **Posters stubbed, not fetched.** `page.route('https://image.tmdb.org/**')` fulfils a tiny PNG:
   the browser's CSP check happens before the request reaches the route, so an `img-src` regression
   still shows, and CI needs no network.
5. **Skip, don't fail, without a build — locally only.** The spec checks `dist/index.html` and calls
   `test.skip(…, 'run npm run build first')`. Under `CI` a missing build fails instead (CI builds
   before e2e, so a missing `dist` there is a broken pipeline).

## Risks / Trade-offs

- [A stale local `dist/` is tested] → the skip message and CLAUDE.md say to rebuild; CI always
  builds fresh. Accepted for local runs.
- [Production mode changes something the dev-server tests rely on] → decision 1's check (no route
  reads `NODE_ENV`); the first full narrowed run of the existing areas confirms it.
- [The build's chunk names change] → the tests open features by role and URL, never by chunk name.
