## Context

See proposal.md – Why. Facts this design relies on:
- `server/server.ts` already honours `PORT` (`parsePort`) and `MOVIES_CSV` (`resolveCsvPath`), and `listen()` rejects on `EADDRINUSE` (exit 1).
- Playwright starts `webServer` entries **before** `globalSetup`, and evaluates `playwright.config.ts` again in every worker. So the temporary copy can't be made in `globalSetup` (too late) or at config top level (runs per worker).
- No spec or helper hard-codes `localhost:3000`; everything goes through `baseURL` and relative `/api` URLs.
- CI already runs e2e on the 5-row template, and the suite is dataset-agnostic by rule.

## Goals / Non-Goals

**Goals:** e2e never talks to a server it didn't start, never serves the user's file, keeps a trace for local failures, and runs faster.

**Non-Goals:** changing `npm run dev`'s ports or behaviour; removing the write guard; making `VITE_PORT` a general dev setting (Batch O); CI sharding.

## Decisions

1. **A launcher script owns the temp copy: `scripts/e2e-api.mjs`.** It wipes and re-creates the fixed folder `<os.tmpdir()>/movie-dash-e2e` (passed in as `E2E_DIR` by `playwright.config.ts`, from `tests/e2eCatalogueDir.ts`), copies `E2E_CSV ?? public/movies.template.csv` to `movies.csv` there, then spawns `process.execPath --import tsx server/server.ts` with `PORT=5100`, `MOVIES_CSV=<copy>`, `CLIENT_ORIGIN=http://localhost:3100`, stdio inherited. On the child's exit, or on SIGINT/SIGTERM (forwarded to the child), it removes the folder and exits with the child's code. A missing `E2E_CSV` file fails at once with a clear message.
   - *Alternatives:* `globalSetup` copy (runs after webServer starts); copy at config top level (re-runs in each worker); a fixed path such as `test-results/e2e.csv` (Playwright cleans `test-results/` at start, and it would outlive crashes anyway). A per-run temp folder keeps parallel local runs from different checkouts apart.
   - *Revised 2026-12-09 (B232):* the first version used `mkdtemp` and relied on the launcher's exit cleanup plus a 24 h sweep of stale `movie-dash-e2e-*` folders. Playwright force-kills `webServer` processes (`taskkill /T /F` on Windows), so the cleanup never ran, and with `E2E_CSV=src/movies.csv` the leftover was a full copy of the user's catalogue. Now the folder has a fixed name and the run's `globalTeardown` (`tests/e2eTeardown.ts`) deletes it; the launcher wipes it on start in case a teardown didn't run. Two runs can't share it: Playwright fails a run whose ports are busy before starting any `webServer` command. The launcher refuses an `E2E_DIR` that isn't `movie-dash-e2e` directly under the OS temp folder, since it deletes it recursively.
   - Every worker reaches the API through Vite's proxy as one client, so the launcher sets `API_RATE_LIMIT` (`parseRateLimit` in `server/bootstrap.ts`) far above the 300 req/min default (B233).
2. **`webServer` is an array:** API first (`url: http://127.0.0.1:5100/api/health`), then `npx vite --port 3100 --strictPort` with `API_PORT=5100` (`url: http://localhost:3100`). `reuseExistingServer: false` always: Playwright then errors if the port already answers. `baseURL: http://localhost:3100`.
3. **`vite.config.ts` reads only `API_PORT`** for the proxy target (`http://127.0.0.1:${API_PORT ?? 5000}`), validated as 1–65535 (else throw at config load). The web port comes from the CLI flag, so `server.port: 3000` stays the default. *Alternative:* a full `VITE_PORT`/`API_PORT` pair: that's Batch O's broader dev-config idea; this change needs only the proxy target.
4. **Trace:** `trace: process.env.CI ? 'on-first-retry' : 'retain-on-failure'`.
5. **Parallelism:** `fullyParallel: true`, `workers: process.env.CI ? 2 : undefined` (Playwright default: half the cores). Every mutation is `page.route`-mocked and each test has its own context and sessionStorage, so tests share only the read-only server. Gate (reworded 2026-12-09, was three consecutive clean local full runs): a green CI run with 0 flaky tests in its Playwright report, plus one clean full local run. CI's retry would hide a parallel-only failure, so "0 flaky" stands in for local retries 0; the local run still covers what CI can't: half the cores as workers instead of 2, Windows port/temp-folder cleanup, and never touching a running `npm run dev` or `src/movies.csv`. Accepted cost: one local run catches a rare load-dependent timeout less reliably than three (B263 is one). A test that fails only in parallel is fixed if the cause is clear; otherwise its `describe` gets `test.describe.configure({ mode: 'serial' })` with a comment. If more than two suites need that, fall back to `fullyParallel: false` and record why in CLAUDE.md.
6. **CI:** drop "Seed CSV fixture". The `CI` env var still turns on `forbidOnly`/retries.

## Risks / Trade-offs

- [Local runs lose the real dataset's coverage (1,989 rows: pagination, many genres)] → `E2E_CSV=src/movies.csv npm run test:e2e` runs on a copy of it on demand.
- [Vite's first-load dependency optimisation under several parallel workers can trigger a full reload mid-test] → the API `url` check and Vite's own readiness come first; if reloads show up in the gate runs, add the routes' entry files to `server.warmup.clientFiles` for the e2e run only (env-gated).
- [Two servers to start → slower start] → only a few seconds; both were already started by `npm run dev`.
- [A tool or habit that runs `npx playwright test` against a running dev server breaks] → documented in CLAUDE.md; `--ui` mode uses the same config and servers.

## Migration Plan

No data or API migration. Rollback = revert the config files; the launcher script is unused without them.
