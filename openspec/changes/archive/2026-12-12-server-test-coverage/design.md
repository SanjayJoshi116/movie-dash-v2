## Context

`server/app.ts`: `cors({ origin: clientOrigin })` (string → fixed `Access-Control-Allow-Origin`),
`compression()` (default 1 kB threshold), `rateLimit({ standardHeaders: true, legacyHeaders: false })`
(express-rate-limit 8: `true` = `draft-6` → `RateLimit-Policy`/`-Limit`/`-Remaining`/`-Reset`).
Tests use `fetch` through `request()`, and `node:http` where `fetch` can't control a header
(`hostCheck.test.ts`). CI: one `ubuntu-latest` job, Node 22; scripts pass the test glob as a string
to `tsx --test`, which Node expands itself, so they already work under `cmd.exe` (the user's
Windows machine runs them).

## Goals / Non-Goals

**Goals:** pin the three promises; find (not enforce) coverage gaps; full server + unit suites on
Windows in CI.

**Non-Goals:** a coverage threshold or badge; e2e or build on Windows; changing CORS to reflect
multiple origins; Node version matrix.

## Decisions

1. **`node:http` for the compression and CORS requests.** `fetch` decodes gzip transparently, which
   hides the encoded body, and may restrict `Origin`; `node:http` sends exactly the headers given and
   returns raw bytes (gunzip with `zlib` to compare). Rate-limit headers can use `request()`.
2. **CORS "another origin" asserts the fixed header**, not its absence: with a string `origin`,
   `cors` always answers the configured value; the browser's own check refuses the mismatch. The
   spec is written in those terms ("names only the configured origin").
3. **Coverage via Node's built-in `--experimental-test-coverage` through `tsx --test`.** First task
   is a spike: check that the report maps to `.ts` lines (tsx emits inline source maps; add
   `--enable-source-maps` if needed). If it can't map usefully, record that in the change and skip
   the script rather than add `c8` without asking.
4. **Windows job separate, not a matrix.** The Linux job does lint/build/bundle/e2e; a matrix would
   duplicate them on Windows. The new job: checkout, setup-node 22 with npm cache, `npm ci`,
   `npm run test:server`, `npm run test:unit`; `permissions: contents: read` stays workflow-wide.
   `core.autocrlf` on the runner checks files out with CRLF — fixtures are built in code, so no
   checked-in CSV is affected (`helpers.ts` normalises the template).

## Risks / Trade-offs

- [The Windows job finds failures on day one] → that is its purpose; each gets a B-ID, fixed in this
  change or, if large, its own change with the job marked `continue-on-error` until then (decided at
  apply time with the user).
- [Port/EADDRINUSE or temp-dir cleanup differences on Windows runners] → tests listen on port 0 and
  remove temp dirs with `force: true`.
- [Coverage numbers mislead] → print-only, used to pick tests, never as a gate.

## Coverage spike outcome (2026-12-12)

- `tsx --test --experimental-test-coverage` on Node 24.20 reports the `.ts` files, but without `--enable-source-maps` the uncovered line numbers point at the transpiled output (they landed on interface lines in `catalogueStore.ts`). With `--enable-source-maps` they map to the source. Usable: `npm run test:server:coverage` = both flags plus `--test-coverage-exclude=server/__tests__/**` over every server test file. It only prints the report: no threshold, not in CI.
- First full run (258 tests): 97.7 % lines and 95.0 % branches overall; `routes/catalogue.ts` 100 % lines, `catalogueStore.ts` 99.6 %. Uncovered in the store and routes:
  - `catalogueStore.ts` 420–421: a failed backup prune only logs
  - `routes/tmdb.ts` 238–240: import `503` with no TMDB key (search's `503` is tested)
  - `routes/tmdb.ts` 329–331: a refresh whose TMDB body has no title → `failed`
  - `routes/tmdb.ts` 374–376: a refresh whose rewrite fails → `500 "Failed to save refreshed movies"`
  - `app.ts` 138–140: the error middleware when headers were already sent
  None is a known bug. They are candidates for tests, not part of this change.
