## 1. verify

- [x] 1.1 `package.json` `verify`: lint → type-check → type-check:server → check:spec-tests → check:review-tracker (`&&` chain)

## 2. Dev runner

- [x] 2.1 `scripts/devRunner.ts` (pure): `ownerFromNetstat`, `ownerFromLsof`, `nameFromTasklist`, `stopPlan(platform, pid, userStop)`, `parseProcessTable`/`descendantsOf`, `exitCodeFor`/`nextReason`/`stopMessage`, `busyPortMessage`, `prefixLines`
- [x] 2.2 `scripts/dev.ts`: port check by binding (3000 on `localhost`, 5000 on `127.0.0.1`), owner lookup, then spawn web (`vite`, plus `--host` with `--lan`) and API (`tsx watch server/server.ts`) with `[web]`/`[api]` prefixes; stop both trees on Ctrl+C/SIGTERM/SIGHUP, either exit or the API not listening within 30 s, a user stop with an 11 s grace; exit code from `exitCodeFor`
- [x] 2.3 `package.json`: `dev` → `tsx scripts/dev.ts`, `dev:lan` → `tsx scripts/dev.ts --lan`; remove `concurrently` (lockfile updated)
- [ ] 2.4 Manual check on Windows: start, Ctrl+C → ports 3000/5000 free and no orphan node processes; Ctrl+C during a queued import write → the row lands whole; a held port 3000 → message names the PID and nothing starts; API start failure (`PORT=abc` in `.env`) → web stops within 30 s, exit code non-zero

## 3. Tests

- [x] 3.1 `tests/unit/devRunner.test.ts`: netstat/lsof samples (owner found, extra columns, IPv6 line, nothing listening, garbage), stop commands per platform, exit codes, the busy-port message
- [x] 3.2 A unit check that `verify` runs the five steps in order and no test suite (reads `package.json`)

## 4. Records

- [ ] 4.1 README (scripts table: `verify`, `dev`; Contributing points at `verify`), CLAUDE.md (Commands: `verify`, the runner; Windows gotcha: what the runner fixes and the hard-kill limit), CHANGELOG, features.txt, IDEAS.md Batch O P2.4/P2.5 ✅ Done
- [x] 4.2 Tag every scenario of this change's delta spec (`dev-quality-gates | One command…`, the two stop scenarios, `Port 3000 taken`) in the unit tests; delete `dev-quality-gates | Port 3000 taken` from `openspec/untested-scenarios.txt` once tagged
- [ ] 4.3 `BUG_BACKLOG.md` §6: rows for `scripts/dev.ts`, `scripts/devRunner.ts`, `tests/unit/devRunner.test.ts`

## 5. Verify

- [x] 5.1 Narrowed runs (wait for the go-ahead): `npx tsx --test tests/unit/devRunner.test.ts`, eslint on the new files, `npm run type-check`, `npm run verify` itself, the manual Windows check (2.4)
