## 1. Launcher and dev proxy

- [x] 1.1 Add `scripts/e2e-api.mjs`: temp folder under `os.tmpdir()` (fixed name `movie-dash-e2e`, wiped on start and removed by `globalTeardown`, B232; was `mkdtemp` + 24 h sweep), copy `E2E_CSV` or `public/movies.template.csv` to it (missing source → clear error, exit 1), spawn `node --import tsx server/server.ts` with `PORT=5100`, `MOVIES_CSV`, `CLIENT_ORIGIN=http://localhost:3100`; forward SIGINT/SIGTERM, remove the folder on exit, exit with the child's code; delete stale `movie-dash-e2e-*` folders older than 24 h on start
- [x] 1.2 `vite.config.ts`: proxy target `http://127.0.0.1:${API_PORT}` with `API_PORT` validated 1–65535, default 5000; update the comment
- [x] 1.3 Check `npm run dev` still serves on 3000 and proxies to 5000 (`/api/health` through 3000) (2026-12-09: `/api/health` through 3000 and on 5000 both `ok`, 1989 movies; the page loads)

## 2. Playwright config

- [x] 2.1 `webServer` → array: API via `node scripts/e2e-api.mjs` (health URL on 5100), web via `npx vite --port 3100 --strictPort` with `API_PORT=5100`; `reuseExistingServer: false`; `baseURL: http://localhost:3100`
- [x] 2.2 `trace: process.env.CI ? 'on-first-retry' : 'retain-on-failure'`; update the retries comment
- [x] 2.3 Run the suite with `npm run dev` running at the same time: passes, and `src/movies.csv`'s mtime and hash are unchanged afterwards; the temp folder is gone (2026-12-09: 186/186 with `npm run dev` running; mtime, size and SHA-256 unchanged; folder gone)
- [x] 2.4 Hold port 3100 with a dummy listener: the run fails before tests start, naming the port (2026-12-09: a busy 3100 or 5100 fails in ~8 s naming the port and leaves no catalogue copy, after starting Vite before the API, B241. A listener that accepts TCP but never answers HTTP hangs Playwright's readiness check instead)
- [x] 2.5 `E2E_CSV=src/movies.csv npm run test:e2e` passes (dataset-agnostic assertions) and leaves `src/movies.csv` unchanged (2026-12-09: 186/186 in 9.7 min on the real catalogue, which was unchanged)
- [x] 2.6 Force a failing tmp spec (`tests/x.tmp.spec.ts`): the HTML report has a trace; delete the spec (2026-12-09: the HTML report kept the trace; spec deleted)

## 3. Parallel runs

- [x] 3.1 `fullyParallel: true`, `workers: process.env.CI ? 2 : undefined`
- [x] 3.2 A green CI run whose Playwright report shows 0 flaky tests (none passing only on retry), plus one clean full local run (`npm run test:e2e`, retries 0); fix any order-dependent test, or mark its describe serial with a reason (fallback rule in design.md decision 5). Reworded 2026-12-09 from "three consecutive clean local full runs". CI half done: run 48349196590 on 6804e8d, Playwright report 211/211 expected, 0 flaky, 0 failed, 5 m 51 s (2 workers). Local half done 2026-12-10: `npm run test:e2e`, 221/221 passed, retries 0, 13.1 min (789 s, default workers, template catalogue)
- [x] 3.3 Note the before/after wall-clock time in the CHANGELOG entry (2026-12-10: no pre-change timing was ever recorded, so the entry gives the measured after times and says so)

## 4. CI and docs

- [x] 4.1 `ci.yml`: remove the "Seed CSV fixture" step
- [x] 4.2 CLAUDE.md: `test:e2e` command text (own servers on 3100/5100, temp template copy, `E2E_CSV`, trace), Known gotchas (orphan/port note now only about `npm run dev`; drop the `playwright.tmp.config.ts` recipe), CI section, Data section's "e2e needs a populated CSV" line
- [x] 4.3 `IDEAS.md` Batch C: mark P1.1 and P2.4 as this change
- [x] 4.4 `npm run lint`, `npm run build`, `npm run test:e2e` and a green CI run
