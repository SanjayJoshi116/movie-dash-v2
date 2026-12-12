## Why

Every e2e test runs against Vite dev, which sends no Content-Security-Policy, serves unbundled
modules and doesn't use the server's static hosting. So the policy (`script-src 'self'`,
`img-src 'self' data: https://image.tmdb.org`, `connect-src 'self'`), the hashed lazy chunks, the
client-route fallback and the production build's behaviour are never exercised in a browser;
`hosting.test.ts` checks them over HTTP only, and CLAUDE.md asks to "verify under `server:prod`" by
hand (IDEAS.md Batch M P1.2; open question settled 2026-12-12: run it on every CI run, it's a
handful of tests).

## What Changes

- The e2e API (`scripts/e2e-api.mjs`) starts the server in production mode, so the same process on
  port 5100 serves the built app from `dist/` beside the API, on the same temp catalogue. The Vite
  dev server on 3100 and every existing test are unchanged (they only use `/api` through it).
- A third Playwright project, `chromium-prod` (Desktop Chrome, `baseURL` `http://127.0.0.1:5100`),
  runs only the new `tests/prod.smoke.spec.ts`; the `chromium` project ignores that file.
- The smoke tests, each also failing on any CSP violation the page reports:
  - every route loads, and reloading a deep address (`/stats?tab=people`, `/movies?genre=…`) gets
    the app back (fallback), not a 404 or raw JSON;
  - `/movies?…&movie=<id>` opens that movie's drawer straight from the address;
  - the Stats tabs, the movie drawer and the Add Movie dialog load their lazy chunks;
  - a poster from `image.tmdb.org` is allowed (the request is answered by a stub image, so no
    network);
  - the dev-only chart registry is absent (`window.__charts` undefined).
- Without a build (`dist/index.html` missing) the project's tests skip with a message saying to run
  `npm run build`; CI builds before e2e, so there they always run.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `dev-quality-gates`: a new requirement that the built app is smoke-tested in a browser under its
  production headers.

## Impact

- `scripts/e2e-api.mjs` (spawn with `--production`), `playwright.config.ts` (third project, chromium
  `testIgnore`), new `tests/prod.smoke.spec.ts`; maybe a small helper in `tests/helpers.ts` for the
  CSP listener.
- No app code unless the smoke run finds a CSP or hosting problem (then a B-ID, fixed here).
- CI: no new step; the e2e step already runs after `npm run build`. Adds a few seconds.
- Docs: CLAUDE.md (`test:e2e` paragraph: the prod project and that it needs a build; the "verify
  under `server:prod`" note now points at it), README e2e section, IDEAS.md Batch M P1.2, CHANGELOG.
- Independent of the other Batch M changes; with `e2e-silent-failures` landed first it also gets
  the console-error guard for free.
