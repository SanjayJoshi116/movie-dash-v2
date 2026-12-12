## Why

Two kinds of e2e failure pass silently today. Only 2 of 283 tests listen for `pageerror`, so a React
warning, an antd deprecation warning (how antd 6 renames surface), a key warning or an unhandled
rejection never fails a run. And CI keeps `retries: 1`, so a test that fails once and passes on retry
is green and nobody looks: B264 recurred twice that way before `test.slow()` fixed it (IDEAS.md
Batch M P1.1 and P2.3, grouped because both make an existing failure visible and both live in the
shared Playwright setup).

## What Changes

- **Browser errors fail the test.** An automatic fixture in `tests/helpers.ts` collects, for every
  page of the test's browser context, uncaught page errors and console messages of type `error`;
  at the end of the test it fails if any arrived that the test didn't expect, and attaches them.
  - Not counted: Chromium/WebKit's `Failed to load resource…` lines, which every mocked 4xx/5xx and
    every write-guard abort produces (decided 2026-12-12: ignore all of them — a real failed download
    still surfaces as a page error, an error view or a failed assertion).
  - A test that provokes an error on purpose (a crashed route, a failed chunk) declares it:
    `allowConsoleErrors(page, /pattern/)`.
  - A short `CONSOLE_ALLOWLIST` (same shape and staleness rule as `A11Y_ALLOWLIST`: reason, ref,
    fails when it matched nothing) holds known third-party noise found on the first run.
- **Flaky tests are listed in CI.** A small Playwright reporter writes the tests that failed and
  then passed on retry (outcome "flaky") to `$GITHUB_STEP_SUMMARY` and the log. The build stays
  green for now; once the list has stayed empty for a while, `failOnFlakyTests` can be switched on
  (a later decision, not this change).

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `dev-quality-gates`: two new requirements — an e2e test fails on unexpected browser errors; flaky
  e2e tests are reported in CI.

## Impact

- Tests: `tests/helpers.ts` (fixture, `allowConsoleErrors`, `CONSOLE_ALLOWLIST`), the two existing
  `pageerror` listeners in the Edge Cases tests (folded into the fixture), tests that crash a page on
  purpose (opt-ins), new `tests/flakyReporter.ts`, `playwright.config.ts` (reporter list).
- App code only if the first run finds real warnings: each becomes a B-ID, fixed here or allowlisted
  with a reason.
- Covers `a11y.spec.ts` and the WebKit smoke too (they import `test` from `helpers.ts`).
- Docs: CLAUDE.md (`test:e2e` paragraph: the fixture, the opt-in, the allowlist, the reporter),
  README e2e section, IDEAS.md Batch M P1.1/P2.3, CHANGELOG.
- After `e2e-split-by-area`.
