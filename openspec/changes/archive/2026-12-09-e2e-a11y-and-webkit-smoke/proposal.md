## Why

Contrast bugs were found by hand three times (B203, B209, B210), and the accessible-ui spec is large, yet nothing checks it automatically. Separately, the suite runs only on desktop-class Chromium. The likeliest other client, a phone on `npm run dev:lan` (iOS Safari = WebKit), is never exercised.

## What Changes

- New e2e accessibility scans with `@axe-core/playwright` (WCAG 2.1 A/AA rules), in dark and light themes:
  - Dashboard;
  - Movies: table, grid, movie drawer open, filters drawer open, Add Movie dialog open;
  - Stats: every tab.

  The run **fails** on any serious or critical violation. Known exceptions go in a short, reviewed allowlist (rule + selector + reason), each tied to a B-ID.
- Violations the first scan finds are fixed in this change when the fix is local and small. Anything bigger is logged in `BUG_BACKLOG.md` and allowlisted.
- A `webkit-mobile` Playwright project (iPhone profile) runs a small new smoke spec on mocked data: Dashboard renders, bottom-nav to Movies, search, open a movie, filters drawer, Stats tab switch, theme toggle. The full suite stays Chromium-only.
- CI installs WebKit alongside Chromium.

Not included: Firefox (its chunk-retry behaviour is "may cache", so a test can't pin it), `eslint-plugin-jsx-a11y` (peer range ends at ESLint 9), visual regression (Batch C P3.4, waiting on a committed screenshot script).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `accessible-ui`: adds a requirement that the main views pass automated accessibility checks in both themes.
- `dev-quality-gates`: adds a requirement that core flows are smoke-tested on a mobile WebKit browser.

## Impact

- New devDependency `@axe-core/playwright` (no install scripts).
- New `tests/a11y.spec.ts`, `tests/smoke.mobile.spec.ts`, an `expectNoA11yViolations()` helper and allowlist in `tests/helpers.ts`.
- `playwright.config.ts` (projects), `.github/workflows/ci.yml` (`playwright install --with-deps chromium webkit`), CLAUDE.md (Testing, Commands, CI), possibly small app fixes found by the first scan.
- Depends on landing order: `hermetic-e2e-runs` edits the same config and workflow, so it lands first.
