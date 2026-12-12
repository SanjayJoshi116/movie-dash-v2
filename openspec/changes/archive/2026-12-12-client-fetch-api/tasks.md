## 1. Request layer

- [x] 1.1 `src/utils/api.ts`: `ApiRequestError` (`kind`, `status`, `body`), `getJson` (params without `undefined`, `signal`, returns `{ data, etag }`), `postJson` (JSON body and header), `deleteJson`; a 2xx non-JSON body resolves as text; `isAborted(err)`
- [x] 1.2 `tests/unit/api.test.ts` with a stubbed global `fetch`: params encoding, ETag read, non-2xx → `http` with parsed body / no body, rejection → `network`, `AbortError` → `aborted`, POST headers and body, non-JSON 2xx

## 2. Switch the client

- [x] 2.1 `src/utils/httpError.ts`: `serverErrorMessage`/`hasStatus` read `ApiRequestError`; add `isAborted` (or re-export it)
- [x] 2.2 `src/contexts/moviesLoad.ts`: `classifyLoadError` on `ApiRequestError` (same table); comment updated
- [x] 2.3 `src/contexts/MoviesContext.tsx`, `src/components/AddMovieModal.tsx`, `src/components/MovieDrawer.tsx`, `src/pages/Movies.tsx`: use the layer; `isAborted` where `axios.isCancel` was; no `axios` import left under `src/`
- [x] 2.4 `tests/unit/moviesLoad.test.ts`: the same cases built as `ApiRequestError`s

## 3. Guard

- [x] 3.1 `scripts/bundleChecks.ts`: `FORBIDDEN_MODULES` + `forbiddenModuleHits(chunks)`; `scripts/check-bundle.ts` fails on a hit naming module and chunk; unit cases in `tests/unit/bundleChecks.test.ts`
- [x] 3.2 Build and record the new landing size (gzip) and the `DrilldownContext` chunk size: landing 333.34 → 315.69 kB gzip, `DrilldownContext` 27.49 → 9.89 kB gzip

## 4. Records

- [x] 4.1 CLAUDE.md (stack line: axios is server-only; `check:bundle` paragraph; `MoviesContext`/`httpError` mentions of axios), README, features.txt, CHANGELOG, IDEAS.md Batch N P2.2 ✅ Done
- [x] 4.2 Tag the two scenarios: `// spec: frontend-performance | HTTP client library back in the bundle` in `bundleChecks.test.ts`, `… | Load failures read the same as before` in `moviesLoad.test.ts`

## 5. Verify

- [x] 5.1 Narrowed runs (wait for the go-ahead): `npx tsx --test tests/unit/api.test.ts tests/unit/moviesLoad.test.ts tests/unit/bundleChecks.test.ts`, eslint on the changed files, `npm run type-check`, `npm run build`, `npm run check:bundle`, e2e for the touched flows: `npx playwright test --project=chromium tests/edge-cases.spec.ts tests/movies-mutations.spec.ts tests/movie-drawer.spec.ts` plus `--grep "Refresh from TMDB|bulk|first load"`, and `npx playwright test --project=chromium-prod`
