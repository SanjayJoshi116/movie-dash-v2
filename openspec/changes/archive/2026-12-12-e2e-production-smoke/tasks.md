## 1. Serve the build

- [x] 1.1 `scripts/e2e-api.mjs`: spawn `server/server.ts` with `--production` (comment: why one process); confirm with a grep that no server route reads `NODE_ENV`
- [x] 1.2 `playwright.config.ts`: project `chromium-prod` (Desktop Chrome, `baseURL` `http://127.0.0.1:5100`, `testMatch` `prod.smoke.spec.ts`); `chromium` ignores that file

## 2. Smoke tests

- [x] 2.1 New `tests/prod.smoke.spec.ts`: skip locally without `dist/index.html` (fail under `CI`); init-script CSP violation recorder, asserted empty in every test
- [x] 2.2 Routes load and deep addresses survive a reload (`/`, `/movies?genre=…`, `/stats?tab=people`)
- [x] 2.3 `/movies?…&movie=<id>` opens the drawer; Stats tabs, the movie drawer and Add Movie load their chunks
- [x] 2.4 Posters: `image.tmdb.org` routed to a stub PNG, shown without a violation; `window.__charts` is undefined
- [x] 2.5 Mutation check: temporarily drop `https://image.tmdb.org` from `img-src` in `CSP_DIRECTIVES`, rebuild not needed (header is server-side), confirm the smoke fails naming `img-src`; revert

## 3. Records

- [x] 3.1 Any problem found: next B-ID in `BUG_BACKLOG.md`, fixed here
- [x] 3.2 CLAUDE.md (`test:e2e`: the prod project, needs `npm run build` locally; the "verify under `server:prod`" note points at it), README e2e section, features.txt, `IDEAS.md` Batch M P1.2 ✅ Done, CHANGELOG
- [x] 3.3 Tag this change's scenarios with `// spec: dev-quality-gates | <Scenario>` in `tests/prod.smoke.spec.ts`; "No build locally" via the skip test or `# manual`

## 4. Verify

- [x] 4.1 Narrowed runs (wait for the go-ahead): `npx eslint scripts/e2e-api.mjs playwright.config.ts tests/prod.smoke.spec.ts`, `npm run type-check`, `npm run build`, `npx playwright test --project=chromium-prod`, one existing area file to confirm production mode changed nothing for the dev-server tests, and the run once without `dist/` (skip message)
