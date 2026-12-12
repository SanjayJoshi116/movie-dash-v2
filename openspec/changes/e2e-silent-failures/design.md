## Context

`tests/helpers.ts` exports `test = base.extend({ context, request })`: the context fixture installs
the write guard. Every spec (`app` areas, `a11y`, the WebKit smoke) imports `test` from there.
Playwright 1.64 offers context-level `console` and `weberror` events, auto fixtures
(`{ auto: true }`), `testInfo.attach`, and reporter `onTestEnd` with `test.outcome()` returning
`'flaky'`. The app itself logs `console.error` in two places: `ErrorBoundary` and `AppCrashBoundary`
(`componentDidCatch`); React 19 in dev also logs caught render errors.

## Goals / Non-Goals

**Goals:** catch new warnings and errors without per-test boilerplate; keep the noise rule small and
explicit; make flakiness visible without making CI red on a WebKit hiccup.

**Non-Goals:** failing on `console.warn` (React and antd use `console.error` for the warnings that
matter; warn-level noise can come later); failing CI on flaky tests (`failOnFlakyTests` is a later
switch); catching CSP violations (that is `e2e-production-smoke`, which runs the built app with the
policy).

## Decisions

1. **Listen on the context, not the page.** `context.on('console')` and `context.on('weberror')`
   cover every page the test opens, matching the write guard's scope. The collector is an auto
   fixture (`consoleGuard`) that depends on `context`, so it runs for every test with no import
   change.
2. **Expected errors are per test, by pattern.** `allowConsoleErrors(page, ...patterns)` stores
   patterns in a `WeakMap` keyed by the context (reached through `page.context()`); at teardown an
   error is ignored if any pattern matches. *Alternative:* a test annotation — rejected, a pattern
   names *which* error is expected.
3. **Ignore every `Failed to load resource` line.** Decided with the user's open question
   (2026-12-12): narrowing to "routes this test mocked" needs the route list per test and gains
   little, because a real failed fetch or chunk is already visible as an error view, a `pageerror`
   or a failed assertion. The rule is one regex beside the allowlist, documented.
4. **`CONSOLE_ALLOWLIST` copies `A11Y_ALLOWLIST`'s shape** (`{ pattern, files, reason, ref }`) and its
   staleness rule. Workers run in separate processes, so each worker appends to a tally file in the
   run's temp folder (`E2E_CATALOGUE_DIR`): the spec files that ran and each entry's hits.
   `globalTeardown` fails on an entry with no hit only if one of its `files` ran, so a narrowed run
   ("test only what changed") never reports an entry it didn't exercise as stale. *Alternative:* one dedicated test per entry asserting it fires — kept as the
   fallback if the tally proves brittle. Target: an empty list; past ~5 entries, stop and review
   with the user.
5. **Fail at teardown with an attachment**, not `expect.soft` mid-test: the messages are attached as
   `console-errors.json` and the fixture throws one error listing them, so the report shows them
   beside the trace.
6. **Flaky reporter as its own file.** `tests/flakyReporter.ts` implements `onTestEnd`/`onEnd`,
   collects `outcome() === 'flaky'`, prints them and appends a markdown list to
   `$GITHUB_STEP_SUMMARY` when set. Added to `reporter` beside `html` and `list`. It's not a spec
   file, so `testMatch` doesn't pick it up.

## Risks / Trade-offs

- [The first run finds many warnings] → expected; each gets a B-ID and is fixed or allowlisted with
  a reason; budget a pass for it in tasks.
- [Teardown tally across workers is fiddly] → it uses the run's existing temp folder
  (`E2E_CATALOGUE_DIR`), which `globalTeardown` already owns; if it proves brittle, fall back to
  checking staleness in a dedicated test per entry (decision 4's alternative).
- [WebKit console text differs from Chromium] → patterns are matched against both in the smoke run;
  the `Failed to load resource` prefix is the same in both engines.
