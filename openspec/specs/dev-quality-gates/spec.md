# dev-quality-gates Specification

## Purpose

Guards in CI and local tooling that keep the test suite meaningful and protect the user's real catalogue file while developing and testing.

## Requirements

### Requirement: Focused tests fail CI
When run in CI, the end-to-end suite SHALL fail if any test or suite is marked as focused (so only it runs), instead of silently running a subset.

#### Scenario: Committed focused test
- **WHEN** a spec containing a focused test is run in CI
- **THEN** the run fails with an error naming the focused test, and no tests are reported as passed

### Requirement: End-to-end specs cannot bypass the write guard
Lint SHALL fail when an end-to-end spec takes its test runner functions from the test library directly instead of the project's guarded test helpers, since only the helpers block writes to the real catalogue. Importing types from the library SHALL remain allowed. Lint SHALL also fail on fixed-duration waits in the end-to-end tests. The guard SHALL cover every page the test's browser context opens and the test's API request client. Lint SHALL fail on API write calls that skip page routing, and on new browser contexts created inside a test.

#### Scenario: Spec imports the unguarded runner
- **WHEN** a spec file imports the test runner function from the test library
- **THEN** `npm run lint` fails, pointing at the import

#### Scenario: Type-only import
- **WHEN** a spec file imports only types from the test library
- **THEN** lint passes

#### Scenario: Fixed sleep in a test
- **WHEN** a test calls a fixed-duration wait
- **THEN** `npm run lint` fails

#### Scenario: Second page in the same test
- **WHEN** a test opens another page in its context and that page sends an unmocked DELETE to the catalogue API
- **THEN** the request is blocked and the catalogue file is unchanged

#### Scenario: Direct API write
- **WHEN** a test calls a write method (POST, PUT, PATCH, DELETE or a raw fetch) on an API request client
- **THEN** `npm run lint` fails, and the guarded request fixture refuses the call at run time

### Requirement: Tests and build configs are type-checked
The production build check SHALL type-check the end-to-end specs, their helpers and the build/test configuration files, not only the application source.

#### Scenario: Wrong helper argument
- **WHEN** an end-to-end spec calls a helper with an argument of the wrong type
- **THEN** `npm run build` fails with a type error

### Requirement: Lint warnings fail the lint step
`npm run lint` SHALL exit non-zero when it reports any warning. It SHALL NOT lint gitignored throwaway files named `*.tmp.*`.

#### Scenario: Unused variable
- **WHEN** a source file has an unused variable that lint reports as a warning
- **THEN** `npm run lint` exits non-zero

#### Scenario: Throwaway script present
- **WHEN** a gitignored `something.tmp.mjs` script exists in the repo
- **THEN** `npm run lint` ignores it

### Requirement: The dev server refuses a busy port
The web dev server SHALL exit with an error when its port is already in use, rather than starting on a different port.

#### Scenario: Port 3000 taken
- **WHEN** `npm run dev` starts while another process holds port 3000
- **THEN** the web dev server reports the port as in use and does not start on another port

### Requirement: Shared display helpers have unit tests
The shared formatting, colour and grouping helpers used by the charts and tables SHALL have unit tests that run without a browser or server, and CI SHALL fail when any of them fails. These unit tests SHALL NOT be picked up by the end-to-end runner.

#### Scenario: Broken formatter
- **WHEN** a change makes the revenue formatter return `$1000K` for 999,600
- **THEN** the unit-test step fails in CI

#### Scenario: Separate runners
- **WHEN** the end-to-end suite runs
- **THEN** it does not try to run the unit-test files

### Requirement: Server tests are deterministic and can fail
Server tests SHALL wait for the server to reach a point by observing an event at that point (a stub or hook being called), not by sleeping for a fixed time. A test that injects a fault SHALL assert that the fault was actually triggered. Tests SHALL NOT depend on the operating-system user's file permissions.

#### Scenario: Slow machine
- **WHEN** the server suite runs on a heavily loaded machine
- **THEN** the concurrency tests still reach the state they describe before they act, and pass

#### Scenario: Fault point moves
- **WHEN** a server change shifts which file-system call a test's injected fault lands on
- **THEN** that test fails, saying the fault didn't fire, instead of passing without testing the failure

#### Scenario: Running as root
- **WHEN** the server suite runs as the root user in a container
- **THEN** the write-failure tests still see their writes fail and pass

### Requirement: Formula escaping is one rule, tested to round-trip
The server's catalogue writes and the browser's CSV export SHALL escape the same set of leading characters against formula injection, taken from a single definition. The escaping rule SHALL be tested to round-trip: un-escaping an escaped value gives back the original.

#### Scenario: Round trip
- **WHEN** the unit tests escape and then un-escape each value in the shared case table
- **THEN** every value comes back unchanged

#### Scenario: One definition
- **WHEN** a leading character is added to the formula rule
- **THEN** both the server's stored rows and the exported CSV escape it, with no second list to update

### Requirement: Lint enforces the documented code rules
`npm run lint` SHALL fail, with a message giving the rule's reason, when:
- application code imports the deprecated antd list component;
- application code passes drill-down preset filters in navigation state anywhere but the drill-down context;
- application code uses React's lazy loader directly instead of the retrying wrapper;
- application code splits a value on a comma (as a string or a pattern), or on a separator lint can't read (a variable or expression), outside the shared name-splitting helper;
- server code (not its tests) checks for axios errors outside the TMDB client, calls the global `fetch`, or passes a bare error object to a console or logger call, directly or as a branch of a conditional or logical argument;
- an end-to-end spec uses an `nth-child` selector or an antd class name that antd 6 renamed;
- a stylesheet under `src/` contains a `@media` rule.

The exempt files (the drill-down context, the retrying wrapper, the name-splitting helper, the TMDB client) SHALL still lint clean. Each rule SHALL have a test showing it fires on a violating sample and stays quiet on a compliant one.

#### Scenario: Current code base
- **WHEN** `npm run lint` runs on the current code
- **THEN** it passes

#### Scenario: Direct lazy import
- **WHEN** a page module calls `React.lazy(() => import('./X'))`
- **THEN** `npm run lint` fails, telling the author to use the retrying wrapper

#### Scenario: Bare error logged on the server
- **WHEN** a server route calls `logger.error('failed', err)`
- **THEN** `npm run lint` fails, telling the author to log `describeError(err)`

#### Scenario: Error object as a conditional branch
- **WHEN** a server route calls `console.error(err instanceof Error ? err.message : err)`
- **THEN** `npm run lint` fails, telling the author to log `describeError(err)`

#### Scenario: Comma pattern split
- **WHEN** a page module calls `value.split(/,s*/)`
- **THEN** `npm run lint` fails, telling the author to use the name-splitting helper

#### Scenario: Server test uses fetch
- **WHEN** a server test calls the global `fetch` against a test server
- **THEN** lint passes

#### Scenario: Media query added
- **WHEN** `src/index.css` gains an `@media (max-width: 600px)` block
- **THEN** `npm run lint` fails, naming the file and line

#### Scenario: Rule that never fires
- **WHEN** a rule's selector is mistyped so it matches nothing
- **THEN** the lint-rule unit test for that rule fails

### Requirement: Core flows are smoke-tested on mobile WebKit
The end-to-end run SHALL include a mobile WebKit browser project, emulating a phone, that runs a smoke test of the core flows on mocked catalogue data: the Dashboard renders, the bottom navigation reaches Movies, a search narrows the list, a movie's details open, the filters drawer opens and applies a filter, a Stats tab switch shows that tab, and the theme toggle switches theme. The rest of the suite SHALL keep running on Chromium only. CI SHALL run this project.

#### Scenario: Smoke run
- **WHEN** `npm run test:e2e` runs
- **THEN** the mobile WebKit project runs the smoke test and the Chromium project runs the full suite, and both must pass

#### Scenario: WebKit-only breakage
- **WHEN** a change breaks the bottom navigation on WebKit only
- **THEN** the mobile WebKit smoke test fails while the Chromium suite passes

### Requirement: End-to-end runs use their own servers and a throwaway catalogue
The end-to-end suite SHALL start its own API and web servers on ports reserved for it, different from the ones `npm run dev` uses, and SHALL NOT reuse a server it did not start. The API SHALL serve a temporary copy of the committed template catalogue, created for the run and removed when the run ends. When the `E2E_CSV` variable names a file, the run SHALL serve a temporary copy of that file instead. The user's catalogue file SHALL never be the file the e2e API serves.

#### Scenario: Dev server already running
- **WHEN** `npm run dev` is running and `npm run test:e2e` starts
- **THEN** the suite starts its own servers on its own ports and runs against them, and the dev servers are untouched

#### Scenario: E2E port busy
- **WHEN** another process holds one of the e2e ports
- **THEN** the run fails before any test runs, naming the busy port, instead of testing that process

#### Scenario: Real catalogue untouched
- **WHEN** a local e2e run completes, whether its tests pass or fail
- **THEN** `src/movies.csv` (or the file `MOVIES_CSV` names for the dev server) has the same content and modification time as before the run, and the temporary copy no longer exists

#### Scenario: Run on a copy of another dataset
- **WHEN** `E2E_CSV` names an existing CSV file and the suite runs
- **THEN** the API serves a copy of that file's rows, and the named file itself is never opened for writing

#### Scenario: Dev proxy defaults unchanged
- **WHEN** `npm run dev` runs with no extra variables
- **THEN** the web dev server listens on port 3000 and proxies `/api` to port 5000, as before

### Requirement: Local end-to-end failures keep a trace
A failing end-to-end test run locally SHALL keep a Playwright trace for the failed test. In CI the trace SHALL be recorded for the retried attempt.

#### Scenario: Local failure
- **WHEN** a test fails in a local run (no retries)
- **THEN** the HTML report holds a trace for that test

### Requirement: The catalogue file format is tested on generated values
The server test suite SHALL check the catalogue file's read and write rules on generated values,
not only hand-picked ones: values mixing separators, quotes, line breaks, carriage returns, tabs,
formula characters, a byte-order-mark character, emoji, right-to-left text and long text, in files
with and without a byte-order mark, with LF or CRLF line endings, with and without a trailing
newline. It SHALL check that a written value reads back as written (apart from the documented
normalisations), that rewriting a file the application wrote reproduces it byte for byte, and that
formula escaping is applied exactly once. The generated cases SHALL be the same on every run, and a
failure SHALL report the seed and the value that failed so the case can be replayed.

#### Scenario: An odd value breaks the round trip
- **WHEN** a change to the writer makes a value containing a carriage return read back differently
- **THEN** the server suite fails and prints the seed and the value

#### Scenario: Replaying a failure
- **WHEN** a developer runs the round-trip tests with the reported seed
- **THEN** the same value is generated and the same check fails

#### Scenario: Same cases in CI
- **WHEN** the suite runs twice without a seed given
- **THEN** both runs test the same values

### Requirement: Concurrent catalogue operations are tested as random sequences
The server test suite SHALL run reproducible random sequences of concurrent catalogue operations —
adding, deleting one or many, restoring, refreshing and listing movies, together with another program
appending to or rewriting the catalogue file — with file operations paused at varying points. After
every step it SHALL check that the file and the listed catalogue agree, that no movie id appears
twice, that no row written by another program is lost unless the application was asked to delete
it, that a deleted movie stays deleted unless restored, and that no temporary file is left behind
and no more backups are kept than the limit. A failure SHALL report the seed and the step so it can
be replayed.

#### Scenario: An ordering regression
- **WHEN** a change lets a reload run between an import's file append and its in-memory update
- **THEN** the sequence test fails on a step where the listed catalogue holds a row twice or misses one, and prints the seed

#### Scenario: Another program edits the file during a bulk delete
- **WHEN** a generated step appends a row to the file while a bulk delete of other movies is writing
- **THEN** after the step the appended row is in both the file and the listed catalogue

#### Scenario: Deterministic
- **WHEN** the suite runs twice without a seed given
- **THEN** both runs execute the same sequences

### Requirement: Server and unit tests also run on Windows
Continuous integration SHALL run the server test suite and the unit test suite on Windows as well as
on Linux, for every push and pull request to the main branch, so behaviour that differs on Windows
(file renames under locks, CRLF files, path handling) is checked in full there.

#### Scenario: A Windows-only failure
- **WHEN** a change makes a server test fail only on Windows
- **THEN** the CI run fails on its Windows job

#### Scenario: End-to-end stays on Linux
- **WHEN** CI runs
- **THEN** the Windows job runs no build, lint or end-to-end tests, only the two suites
