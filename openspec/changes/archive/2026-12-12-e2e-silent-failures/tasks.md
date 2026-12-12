## 1. Browser-error guard

- [x] 1.1 `tests/helpers.ts`: auto fixture `consoleGuard` (context `console` type `error` + `weberror`), ignoring `Failed to load resource`; fails at teardown with a `console-errors.json` attachment
- [x] 1.2 `allowConsoleErrors(page, ...patterns)` (per-context `WeakMap`); replace the two hand-written `pageerror` listeners in the Edge Cases tests with the fixture's collected errors
- [x] 1.3 `CONSOLE_ALLOWLIST` (`{ pattern, files, reason, ref }`) + per-worker tally (files run, entry hits) in the run's temp folder, checked in `tests/e2eTeardown.ts`: an entry with no hit fails only when one of its files ran
- [x] 1.4 Opt-ins for tests that crash a page or a chunk on purpose (route `ErrorBoundary`, `AppCrashBoundary`, `ChunkErrorBoundary` cases)

## 2. First run

- [x] 2.1 Run the e2e areas once (narrowed per file, with the go-ahead); every unexpected message: next B-ID in `BUG_BACKLOG.md`, fixed here or allowlisted with a reason

## 3. Flaky report

- [x] 3.1 New `tests/flakyReporter.ts` (outcome `flaky` → log + `$GITHUB_STEP_SUMMARY`, "No flaky tests" otherwise); add to `playwright.config.ts` `reporter`
- [x] 3.2 Check it with a throwaway `tests/*.tmp.spec.ts` that fails on its first attempt only (`--retries=1`), then delete it

## 4. Records

- [x] 4.1 CLAUDE.md (`test:e2e`: fixture, opt-in, allowlist, reporter), README e2e section, features.txt, `IDEAS.md` Batch M P1.1/P2.3 ✅ Done, CHANGELOG
- [x] 4.2 Tag this change's scenarios with `// spec: dev-quality-gates | <Scenario>` in the tests that prove them (the guard's own checks; the flaky reporter check as `# manual` if no committed test can prove it)

## 5. Verify

- [x] 5.1 Narrowed runs (wait for the go-ahead): `npx eslint tests/ playwright.config.ts`, `npm run type-check`, the area files whose tests changed, `npx playwright test tests/a11y.spec.ts` and the WebKit smoke (they use the fixture too)
