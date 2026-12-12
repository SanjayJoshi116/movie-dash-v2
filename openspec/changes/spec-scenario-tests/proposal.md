## Why

Every archived change so far "tested the last spec scenarios" by hand: someone read each new
scenario and looked for a test. Nothing records which test proves which scenario, so a scenario can
be archived with no test, and when a scenario changes nobody knows which tests to re-run, which the
"test only what changed" rule depends on. Tagging all 539 existing scenarios would cost far more than
it gives, so the check is a ratchet: today's untested scenarios are listed once, and every scenario
added or changed from now on must name a test (IDEAS.md Batch L P2.1, trimmed 2026-12-11).

## What Changes

- **Tags:** a test names the scenario it proves with a comment line `// spec: <capability> | <Scenario name>`
  directly above (or inside) the test, in Playwright specs, unit tests and server tests alike. Where
  a capability has two scenarios with the same name (4 such pairs today), the tag adds the
  requirement: `// spec: <capability> | <Requirement name> | <Scenario name>`. A test may carry
  several tags.
- **Baseline:** `openspec/untested-scenarios.txt`, generated once, lists every current scenario
  without a tag (one key per line, sorted). It may only shrink.
- **Check:** `npm run check:spec-tests` (`scripts/check-spec-tests.ts`, pure logic in
  `scripts/specTests.ts`) reads the scenarios in `openspec/specs/**/spec.md` and in open changes'
  delta specs (`ADDED`/`MODIFIED`), and the tags in `tests/**` and `server/__tests__/**`. It fails
  when: a scenario has no tag and isn't in the baseline; a baseline line is now tagged or names no
  scenario (stale: delete the line); a tag names no scenario (typo or renamed scenario); a tag is
  ambiguous. It prints the scenario → tests map with `--list`.
- CI runs it after lint; the OpenSpec task lists of new changes get a "tag the tests" step.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `dev-quality-gates`: a new requirement that every spec scenario added or changed from now on names
  the test that proves it, enforced by an automated check with a shrinking list of older exceptions.

## Impact

- New: `scripts/specTests.ts`, `scripts/check-spec-tests.ts`, `tests/unit/specTests.test.ts`,
  `openspec/untested-scenarios.txt`; `package.json` script; `.github/workflows/ci.yml` step.
- Existing tests: none need tags on day one (all current scenarios start in the baseline). Tags are
  added when a test or its scenario is touched; each tag removes a baseline line.
- Docs: CLAUDE.md (Commands + the tag convention), `IDEAS.md` Batch L P2.1, CHANGELOG.
- Order: apply after the other open changes (Batch K, the rest of Batch L) are archived, so their
  scenarios enter the baseline instead of failing the first run.
