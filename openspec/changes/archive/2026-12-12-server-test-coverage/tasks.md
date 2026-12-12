## 1. Missing promise tests

- [x] 1.1 CORS (`node:http`): configured origin → `Access-Control-Allow-Origin` equals `clientOrigin`; other origin → same fixed value, never the caller's; never `*`; preflight `OPTIONS /api/movies` lists the methods
- [x] 1.2 Compression (`node:http` + `zlib`): a generated catalogue > 1 kB with `Accept-Encoding: gzip` → `Content-Encoding: gzip`, `Vary` includes `Accept-Encoding`, gunzipped JSON equals the uncompressed list; without the header → no `Content-Encoding`
- [x] 1.3 Rate-limit headers: two requests → `RateLimit-Policy`/`-Limit`/`-Reset` present, `RateLimit-Remaining` decreases by 1; no `X-RateLimit-*`

## 2. Coverage

- [x] 2.1 Spike: `tsx --test --experimental-test-coverage` (± `--enable-source-maps`) on two server test files; reports `.ts` lines? Record the outcome in design.md — usable with `--enable-source-maps` (see design.md)
- [x] 2.2 If usable: `"test:server:coverage"` in `package.json` (print-only), run once, list uncovered branches in the store/routes
- [x] 2.3 Tests for the confirmed gaps (likely: delete gives up after 3 `CatalogueChangedError`s → 500 and file unchanged; `markWritten` stat failure on delete → next op reloads; readiness middleware retries the load on each request while `loadError` is set) — first two added to `hardening.test.ts` before the coverage run (grep showed no test); the readiness retry is already covered by `hardening.test.ts` "recovers once fixed"

## 3. Windows CI

- [x] 3.1 `.github/workflows/ci.yml`: job `server-and-unit-windows` on `windows-latest` (checkout, setup-node 22 + npm cache, `npm ci`, `npm run test:server`, `npm run test:unit`); token stays read-only
- [x] 3.2 Push and read the run; any Windows-only failure → B-ID, fix or decide with the user (design.md risks) — 2026-12-12: first run on 3475e87 green (reported by the user), the Windows job included; no Windows-only failure

## 4. Records

- [x] 4.1 CLAUDE.md (CI section: the Windows job; Commands: `test:server:coverage`), `IDEAS.md` Batch L P1.2/P1.4 ✅ Done, CHANGELOG

## 5. Verify

- [x] 5.1 Narrowed runs (wait for the go-ahead): `npx tsx --test` on the new/changed server test files, `npm run type-check:server`, `npx eslint` on them; the Windows job's first CI run — done 2026-12-12 (exposure tests and the Windows job green on 3475e87)
