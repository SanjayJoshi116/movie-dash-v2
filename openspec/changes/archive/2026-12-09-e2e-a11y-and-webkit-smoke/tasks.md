## 1. Setup

- [x] 1.1 Add devDependency `@axe-core/playwright`; confirm it adds no install scripts (`allowScripts` unchanged) and `npm audit --audit-level=high` stays clean *(checked 2026-12-09: no install script in the lockfile, `allowScripts` only esbuild, audit 0 vulnerabilities)*
- [x] 1.2 `tests/helpers.ts`: `A11Y_ALLOWLIST` (`{ rule, selector, views, reason, ref }`), `expectNoA11yViolations(page, { label, include? })` (waits until `document.getAnimations()` has nothing running, WCAG 2.1 A/AA tags, serious/critical fail, JSON attached, allowlist matches recorded)

## 2. Accessibility scans

- [x] 2.1 `tests/a11y.spec.ts`, `mockMovies()` rows, dark + light (init-script `movieDash_theme`): Dashboard; Movies table, grid, movie drawer open, filters drawer open, Add Movie dialog open; each Stats tab
- [x] 2.2 Stale allowlist entries are reported (revised for B237: each scan fails on its own unmatched entries; the `afterAll` warning and the one-worker mode are gone)
- [x] 2.3 First run report-only (temporary): record the baseline findings *(recorded as B227–B231 in `BUG_BACKLOG.md` §3aa)*
- [x] 2.4 Fix small local findings in app code; log anything structural in `BUG_BACKLOG.md` (next B-IDs) and allowlist it with the B-ID; if the allowlist exceeds ~10 entries, stop and review with the user
- [x] 2.5 Turn enforcement on; full suite passes *(all 24 scans pass, full e2e run 2026-12-09)*

## 3. WebKit mobile smoke

- [x] 3.1 `playwright.config.ts`: `webkit-mobile` project (`devices['iPhone 13']`, `testMatch` smoke spec); Chromium project ignores the smoke spec
- [x] 3.2 `tests/smoke.mobile.spec.ts` (imports from `./helpers`, mocked rows): Dashboard heading + stat cards, BottomNav → Movies, search narrows, open a movie's drawer, filters drawer applies a genre (chip shown), Stats tab switch, theme toggle
- [x] 3.3 Runs green locally on WebKit (`npx playwright install webkit` once)

## 4. CI and docs

- [x] 4.1 `ci.yml`: `npx playwright install --with-deps chromium webkit`
- [x] 4.2 CLAUDE.md: Testing line (new specs, projects, test counts), `test:e2e` notes (axe helper + allowlist rules, WebKit install), CI section
- [x] 4.3 `IDEAS.md` Batch C: mark P2.1 and P3.6 as this change
- [x] 4.4 `npm run lint`, `npm run build`, `npm run test:e2e`, green CI
