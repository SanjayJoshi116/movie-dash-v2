## Context

`playwright.config.ts` runs specs matching `**/*.spec.ts` on its own servers (Vite 3100, API 5100 on a temp template copy), with a context write guard in `tests/helpers.ts` and `mockMovies()` for `GET /api/movies`. Page routes win over context routes, so a screenshot run can mock the catalogue and TMDB search freely. The app already honours reduced motion (antd motion off, Chart.js animation off).

## Goals / Non-Goals

**Goals:** one command, repeatable images, no network, no user data, nothing added to `test:e2e`.

**Non-Goals:** visual regression testing (no image comparison); running in CI; capturing the light theme (optional later).

## Decisions

- **Playwright test runner with a separate config** over a plain `chromium.launch()` script: it reuses `webServer` start-up/teardown, the guard fixtures and `baseURL`. The config imports the base config's `webServer` and sets `testDir: 'scripts/screenshots'`, `testMatch: '*.shots.ts'`, one worker, `retries: 0`. The file name avoids `.spec.ts`, so the main config never picks it up.
- **Fixture in `scripts/screenshots/fixture.ts`**, built with a small seeded generator (`tests/seeded.ts`'s `mulberry32`) over hand-picked fictional names, so it's stable and varied; ids from the reserved 9000000 range; posters `https://image.tmdb.org/t/p/w500/shot-N.jpg` answered with an SVG gradient whose hue comes from the id (so the grid isn't a wall of placeholders), generated in `fixture.ts` — no binary poster files in the repo.
- **Settle before capture:** `reducedMotion: 'reduce'`, `colorScheme: 'dark'`, `await page.evaluate(() => document.fonts.ready)`, wait until every `img` is `complete`, and wait for the chart registry (`window.__charts`) to hold each visible chart (dev build) before `page.screenshot({ fullPage })`.
- **TMDB search mocked** with fictional results for the Add Movie shot.

## Risks / Trade-offs

- [Fictional data shows implausible figures] → check the Dashboard numbers by eye (skill step) before committing.
- [Port clash with a running e2e run] → same `strictPort` failure as e2e; documented in the skill.
- [PNG size grows] → optional `pngquant` step when available; README images stay ≤ ~1 MB total.
