## Why

Locally, `npm run test:e2e` reuses whatever answers on ports 3000/5000, which may be an orphaned `tsx watch` or another project, and it serves the user's **real** `src/movies.csv`. Only the write guard in `tests/helpers.ts` stands between the suite and that file, and CLAUDE.md carries a whole "Known gotchas" entry plus a `playwright.tmp.config.ts` workaround because of it. `MOVIES_CSV` (0.14.0) and `PORT` already exist, so the server side is done; the config just doesn't use them. While in `playwright.config.ts`: a local failure never records a trace (`retries: 0` with `trace: 'on-first-retry'`), and the 161 tests run one at a time.

## What Changes

- The e2e run starts its own API and web dev servers on dedicated ports (5100 / 3100) and never reuses a server it didn't start. A busy port fails the run at once.
- The API serves a **temporary copy** of `public/movies.template.csv`, made fresh for each run and deleted afterwards. `E2E_CSV=<path>` swaps in a copy of another file (e.g. the real catalogue, for wider data coverage); the original is never served.
- `vite.config.ts` reads the `/api` proxy target's port from `API_PORT` (default 5000, so `npm run dev` is unchanged).
- Local failures keep a trace (`retain-on-failure`); CI keeps `on-first-retry`.
- Tests run in parallel (`fullyParallel: true`), gated on a green CI run with 0 flaky tests plus one clean full local run.
- CI drops its "Seed CSV fixture" step. CLAUDE.md's port/orphan gotcha and the `playwright.tmp.config.ts` recipe shrink to what still applies to `npm run dev`.
- The write guard stays (defence in depth).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `dev-quality-gates`: adds requirements that an e2e run uses its own servers and a throwaway catalogue copy, and that local failures keep a trace.

## Impact

- `playwright.config.ts` (webServer array, baseURL, trace, parallelism), `vite.config.ts` (proxy target from env), new `scripts/e2e-api.mjs` (temp copy + server launch + cleanup), `.github/workflows/ci.yml` (seed step removed), CLAUDE.md (Commands, Known gotchas, CI).
- No app or server code changes. No new dependencies.
- `e2e-a11y-and-webkit-smoke` also edits `playwright.config.ts` and `ci.yml`: land this change first.
