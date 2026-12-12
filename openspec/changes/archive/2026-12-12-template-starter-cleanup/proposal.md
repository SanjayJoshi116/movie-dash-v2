## Why

The committed starter catalogue (`public/movies.template.csv`) does three jobs at once — the user's starter file, the default e2e dataset and the default server-test fixture — so any edit to it breaks unrelated server tests, and its rows disagree with what the app writes. Its ids 1–5 are real TMDB films (2 = *Ariel*, 5 = *Four Rooms*), so a kept sample row shows that real film as "Added" in Add Movie; its keyword cells are space-separated words, not the `, `-joined names the import writes; and its five made-up `image.tmdb.org/.../example-poster-N.jpg` URLs go out to the network and 404 in dev and in every e2e run (IDEAS `public/movies.template.csv` P1.1, P1.3, P1.5 — the file says to do them as one change).

## What Changes

- Server tests stop reading the template: the `basic` fixture is built in code (same five rows, ids 1–5, so no test expectation moves), like every other fixture.
- The template's sample rows get ids from a reserved high range (9000001–9000005) that TMDB has not reached, so a kept sample never marks a real film as Added.
- The template's `Keywords/Tags` cells become `, `-joined names (`action, hero, sequel, blockbuster`), the import's format.
- The template's `Poster URL` cells become blank (the documented "no poster" case; the UI shows its placeholder).
- The e2e context guard also routes `https://image.tmdb.org/**` to a local stub image, so no e2e run (including `E2E_CSV` runs on the real catalogue) makes a poster request to the network; the two tests that already route it keep their own page routes, which run first.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `catalog-data-format`: the committed template follows the canonical value format, uses reserved sample ids and holds no external URLs.
- `dev-quality-gates`: server tests don't depend on the template's contents; e2e runs make no poster requests to the network.

## Impact

- `public/movies.template.csv` (ids, keywords, posters; header unchanged).
- `server/__tests__/helpers.ts` (`FIXTURES.basic` built in code; `TEMPLATE_PATH` read only by the header test).
- `tests/helpers.ts` (context route for `image.tmdb.org`).
- e2e tests are dataset-agnostic; any test that hard-codes a template id or poster must be found and fixed (expected: none).
- Users who already copied the old template keep their file; nothing migrates.
