## Why

There is no single command for the cheap whole-repo checks CI runs before its test suites, so they are typed one by one (the user's rule keeps test suites narrowed, which makes the static half the useful "before push" command). And `npm run dev` is a bare `concurrently`: on Windows, stopping it can leave Vite or `tsx watch` running, holding ports 3000/5000 and folder handles, and a busy port only shows as Vite's "port in use" without saying which process holds it (IDEAS.md Batch O P2.4, P2.5; CLAUDE.md "Windows process/port hygiene").

## What Changes

- `npm run verify`: lint → type-check → type-check:server → check:spec-tests → check:review-tracker, stopping at the first failure; no test suites.
- `npm run dev` / `dev:lan` run a small runner (`scripts/dev.ts` via `tsx`) instead of `concurrently`: before starting it checks ports 3000 and 5000 and, when one is held, names the process (PID and name) and starts nothing; it starts Vite and the API, prefixes their output, and when either exits or the user presses Ctrl+C it stops both process trees (`taskkill /T /F` on Windows, process-group kill elsewhere) and exits.
- `concurrently` leaves the dev dependencies.
- The runner's decisions (stop command per platform, reading the port owner from `netstat`/`lsof` output, the exit code) are pure functions with unit tests.

## Capabilities

### New Capabilities

### Modified Capabilities
- `dev-quality-gates`: one command runs the static checks; the dev command names a busy port's owner and stops both servers together.

## Impact

- `package.json` (`verify`, `dev`, `dev:lan`, `concurrently` removed), new `scripts/dev.ts` and `scripts/devRunner.ts`, new `tests/unit/devRunner.test.ts`.
- README (scripts table, Contributing), CLAUDE.md (Commands, Windows gotcha).
- e2e is unaffected: Playwright's `webServer` starts Vite and `scripts/e2e-api.mjs` itself.
