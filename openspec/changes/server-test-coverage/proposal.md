## Why

Three server promises have no test at all (checked 2026-12-11): CORS limited to `CLIENT_ORIGIN`,
compressed responses, and the standard `RateLimit-*` headers (`routes.test.ts` checks only the 429
status). Nothing measures which branches the 206 server tests leave untested. And CI runs the server
and unit suites on Linux only, while the user develops on Windows and runs only narrowed tests
there, so the code with the most Windows-specific behaviour (rename retries on
`EPERM`/`EBUSY`/`EACCES`, CRLF files, `process.cwd()` paths, `.backups/` names) is never run in full
on Windows (IDEAS.md Batch L P1.2, P1.4).

## What Changes

- **CORS tests:** a request with the configured origin gets `Access-Control-Allow-Origin` equal to
  it; a request from another origin gets the same fixed value (the `cors` package with a string
  origin never reflects the caller), so a browser on the other origin is refused; the header is
  never `*`; a preflight `OPTIONS` answers with the allowed methods.
- **Compression tests:** a catalogue list over the 1 kB threshold, requested with
  `Accept-Encoding: gzip`, comes back `Content-Encoding: gzip` with `Vary: Accept-Encoding` and
  decompresses to the same JSON; without `Accept-Encoding` it is uncompressed.
- **Rate-limit header tests:** `/api` responses carry `RateLimit-Policy`, `RateLimit-Limit`,
  `RateLimit-Remaining` (decreasing) and `RateLimit-Reset`, and no legacy `X-RateLimit-*`.
- **Coverage report:** `npm run test:server:coverage` (Node's built-in test coverage, print-only, no
  threshold) to list untested branches; the likely gaps it confirms get tests (the delete giving up
  after 3 `CatalogueChangedError`s, `markWritten`'s stat failure on delete, the readiness retry on
  every request while `loadError` is set).
- **Windows CI job:** a second job on `windows-latest`: `npm ci`, `npm run test:server`,
  `npm run test:unit` (no build, lint or e2e).

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `server-exposure`: a requirement that cross-origin browser access is allowed only for the
  configured client origin (documented in CLAUDE.md, never in a spec).
- `app-hosting`: requirements that API responses are compressed for clients that accept it, and
  that rate-limit state is reported in the standard headers.
- `dev-quality-gates`: a requirement that the server and unit suites also run on Windows in CI.

## Impact

- Tests: new `server/__tests__/exposure.test.ts` (or additions to `routes.test.ts`), plus the gap
  tests the coverage report confirms.
- `package.json`: `test:server:coverage` script. `.github/workflows/ci.yml`: a `windows` job,
  same read-only token.
- No production code change, unless a test or the Windows job exposes a bug (next B-ID, fixed here).
- CI time: the Windows job runs in parallel (~3–4 min); on a private repository Windows minutes are
  billed at twice the Linux rate.
- Docs: CLAUDE.md (CI section, commands), `IDEAS.md` Batch L P1.2/P1.4, CHANGELOG.
