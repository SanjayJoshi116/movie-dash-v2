## Context

`FIXTURES.basic` reads the template (`server/__tests__/helpers.ts:29`) and `start()` defaults to it; about 24 bare `start()` calls in 6 files assume "5 rows, ids 1–5" (e.g. `routes.test.ts`). The e2e API serves a temp copy of the template unless `E2E_CSV` is set (`scripts/e2e-api.mjs:27`); e2e assertions are dataset-agnostic. The e2e context guard routes only `**/api/**` (`tests/helpers.ts:55`). The header is already pinned against `NEW_FILE_COLUMNS` in `tmdbRow.test.ts`.

## Goals / Non-Goals

**Goals:** decouple server tests from the template; make the template match the writer's format; no network from template posters or e2e.

**Non-Goals:** a full template conformance test (dropped in triage: the header test is enough); edge-case rows in the template (they belong in mocked rows); migrating a user's copied template.

## Decisions

- **`basic` keeps today's rows, built in code.** Copy the current five rows (ids 1–5, old keywords and posters are irrelevant to the server tests) into a `csvFile({ header: NEW_FILE_COLUMNS-order header, rows })` call or literal lines. No server test changes its expectations. Alternative — move the tests onto `csvRow` fixtures — touches 24 call sites for no gain.
- **Reserved ids 9000001–9000005.** TMDB ids are about 1.6 M today; 9 M leaves decades of margin, stays within the 1–32 char id rule and the 1–10 digit `tmdbId` lookup. Alternative — negative or non-numeric ids — would fail `isAddressableMovieId`/Refresh's numeric check and exercise odd paths in the starter.
- **Blank posters plus a context route, both.** Blank cells fix dev and the starter; the `image.tmdb.org` context route (stub PNG, like `prod.smoke.spec.ts`'s) covers mocked rows and `E2E_CSV` runs. Page routes run before context routes, so `movies-mutations.spec.ts:214` and `prod.smoke.spec.ts:58` keep working. The prod smoke's CSP check must still see the request reach the stub host (it routes at page level first — unchanged).
- **Keywords:** rewrite the five cells by hand, keeping the same words as names.

## Risks / Trade-offs

- [An e2e test silently relied on template ids or posters] → grep `tests/` for `example-poster`, ids 1–5 against the template before editing; run the narrowed e2e areas that read template rows (Dashboard, Movies grid posters).
- [The context route hides a real poster bug in e2e] → the poster-size tests already route explicitly and assert `src`; the stub only replaces bytes.
