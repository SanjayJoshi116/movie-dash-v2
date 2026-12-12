## Context

`dev`: `concurrently "vite" "tsx watch server/server.ts"`, `dev:lan` the same with `vite --host`. Vite has `strictPort: true`; the API's `listen()` rejects on `EADDRINUSE` (`bootstrap.ts`). Orphans on Windows come from children that outlive the parent (Vite's esbuild service, `tsx watch`'s node child) when the parent is stopped without a tree kill. The review-tracker and bundle scripts already run TypeScript through `tsx`.

## Goals / Non-Goals

**Goals:** `npm run verify`; a dev runner that refuses busy ports with the owner named and stops both trees together; pure, tested decision logic.

**Non-Goals:** surviving a hard kill of the runner itself (`taskkill /PID <runner>` without `/T`: no process can clean up after that; CLAUDE.md keeps the tree-kill advice for that case); restarting a crashed server; changing the e2e servers.

## Decisions

- **A runner instead of trying `concurrently --kill-others` first**: naming the process that holds a port needs a script either way, and once a script runs before the servers, owning their lifecycle is a few more lines. `concurrently` can't name the owner, and its Windows stop behaviour would still need measuring.
- **Start check**: after spawning, the runner connects to 127.0.0.1:5000 every 250 ms; no answer in 30 s → stop both (`no-start`).
- **Port check by binding**: `net.createServer().listen(port, host)` on Vite's `localhost` and the API's `127.0.0.1`; `EADDRINUSE` → find the owner with `netstat -ano -p tcp` (Windows) or `lsof -nP -iTCP:<port> -sTCP:LISTEN` (elsewhere), then the name with `tasklist /FI "PID eq <pid>"` / `ps -p <pid> -o comm=`. Parsing lives in `scripts/devRunner.ts` (`ownerFromNetstat`, `ownerFromLsof`), unit-tested on captured output samples; an unparsable answer still reports the port as busy, without a PID.
- **Children**: `spawn(npx-free command lines)` — `node_modules/.bin/vite[.cmd]` and `tsx watch server/server.ts`, `shell: false` on POSIX with `detached: true` (own process group), Windows `shell: true` for the `.cmd` shims. Output lines are prefixed `[web]` / `[api]`.
- **Stop** (revised after `/code-review`, B312–B315): on SIGINT/SIGTERM/SIGHUP (a closed terminal no longer reaches the detached POSIX groups), either child's `exit`, or the API not listening on 5000 within 30 s (`tsx watch` outlives a server that dies at start-up, so a failed start shows as a closed port, not an exit), stop both with `stopPlan(platform, pid, userStop)`. POSIX: SIGTERM the process group (always, since the group outlives an exited leader), SIGKILL after `GRACE_MS` (11 s, above the API's own 10 s drain). Windows: snapshot the tree from the process table (`parseProcessTable` + `descendantsOf`; Windows keeps a child's parent PID after the parent exits, so an exited server's leftovers are found too), wait up to `GRACE_MS` on a user stop (the servers got Ctrl+C from the console themselves and drain), else none, then `taskkill /F` whatever is left. Exit code: 0 after a user stop (`nextReason`: it wins over a server exit seen first), else the failed child's code, 1 for no start (`exitCodeFor`, `stopMessage`).
- **verify** is a plain `&&` chain in `package.json` (`npm run lint && npm run type-check && npm run type-check:server && npm run check:spec-tests && npm run check:review-tracker`): `&&` works in npm's Windows shell, and stopping at the first failure is what the chain does.

## Risks / Trade-offs

- PID reuse: a snapshot taken from a dead server's PID could in theory match a reused PID's children; the window is the second between the exit and the snapshot.
- The Ctrl+C scenario is proven by the unit-tested stop plan plus a manual Windows check (start, Ctrl+C, `Get-NetTCPConnection -LocalPort 3000,5000` empty); an automated end-to-end test of terminal signals would be flaky.
- `netstat`/`lsof` output formats vary by locale/version: the parser tolerates extra columns and falls back to "busy, owner unknown".
