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
The web dev server SHALL exit with an error when its port is already in use, rather than starting on a different port. The development command SHALL check both of its ports before starting either server and, when one is held, SHALL name the process holding it and start nothing.

#### Scenario: Port 3000 taken
- **WHEN** `npm run dev` starts while another process holds port 3000
- **THEN** it reports port 3000 as in use, names the process holding it, and starts neither server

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

### Requirement: Spec scenarios name the tests that prove them
Every scenario in the current specifications and in open changes' delta specifications SHALL either
be named by at least one automated test, or appear in a recorded list of older untested scenarios.
That list SHALL only shrink: an automated check SHALL fail when a scenario is neither tested nor
listed, when a listed scenario is now tested or no longer exists, and when a test names a scenario
that doesn't exist or matches more than one.

#### Scenario: A new scenario without a test
- **WHEN** a change adds a scenario to a delta spec and no test names it
- **THEN** the check fails and names the scenario

#### Scenario: A listed scenario gets a test
- **WHEN** a test is tagged with a scenario that is still on the untested list
- **THEN** the check fails until that line is removed from the list

#### Scenario: A renamed scenario
- **WHEN** a change renames a scenario that a test names
- **THEN** the check fails on the test's tag until it uses the new name

#### Scenario: Which tests to run
- **WHEN** a developer asks the check for its map
- **THEN** it lists each tagged scenario with the test files that name it

### Requirement: End-to-end tests fail on unexpected browser errors
Every end-to-end test SHALL fail when a page it opened reports an uncaught error or logs a console
error that the test did not declare as expected, and the failure SHALL show the messages. Messages
reporting that a resource failed to load SHALL NOT count, since mocked error responses produce them
on purpose. A test SHALL be able to declare an expected error by pattern, and a shared list of
accepted messages SHALL give each entry a reason and SHALL fail the run when an entry matched nothing
although the tests it applies to ran.

#### Scenario: A warning nobody asserted on
- **WHEN** a page logs a console error during a test that doesn't expect one (for example a deprecated component property warning)
- **THEN** the test fails and its report shows the logged message

#### Scenario: A mocked server error
- **WHEN** a test mocks a 500 response and the browser logs that the resource failed to load
- **THEN** that message doesn't fail the test

#### Scenario: An error the test provokes
- **WHEN** a test crashes a page on purpose and declares the expected error message
- **THEN** the test passes as long as only the declared errors were logged

#### Scenario: A stale accepted message
- **WHEN** an entry in the shared accepted-message list matched no message although the tests it applies to ran
- **THEN** the run fails, naming the entry

### Requirement: Flaky end-to-end tests are reported in CI
A CI end-to-end run SHALL list every test that failed and then passed on retry, by file and title,
in the run's summary, so a flaky test is visible even though the run passes.

#### Scenario: A test passes on retry
- **WHEN** a test fails on its first attempt in CI and passes on the retry
- **THEN** the run passes and its summary lists that test as flaky

#### Scenario: No flaky tests
- **WHEN** every test passes on its first attempt
- **THEN** the summary states that no test was flaky

### Requirement: The built app is smoke-tested in a browser under its production headers
The end-to-end run SHALL include a small set of browser tests against the production build served
by the application's own server, with its Content-Security-Policy and static hosting, on the same
throwaway catalogue as the other end-to-end tests. These tests SHALL fail on any Content-Security-
Policy violation the page reports. They SHALL run on every CI run; locally, when no build exists,
they SHALL be skipped with a message saying how to build.

#### Scenario: Reloading a deep address
- **WHEN** the built app is open at a Stats tab or a filtered Movies address and the page is reloaded
- **THEN** the app loads again at that address, with the same tab or filters

#### Scenario: A movie opened from its address
- **WHEN** the built app is opened at a Movies address that names a movie
- **THEN** that movie's details drawer is shown

#### Scenario: Lazy parts of the built app
- **WHEN** the user opens a Stats tab, a movie's details and the Add Movie dialog in the built app
- **THEN** each loads and no policy violation is reported

#### Scenario: A blocked resource
- **WHEN** a change makes the built app load something its Content-Security-Policy doesn't allow
- **THEN** the production smoke test fails, naming the violated directive and the blocked address

#### Scenario: No build locally
- **WHEN** the end-to-end run starts locally without a production build
- **THEN** the production smoke tests are skipped with a message to run the build first, and the other tests run as usual

### Requirement: The filter pipeline is tested on generated filter combinations
The unit test suite SHALL check the Movies and Stats filter rules against each other on generated
combinations of filters and movies, not only hand-picked ones: a filter state written to the address
SHALL read back as the same state apart from the documented normalisations; the active-filter chips
SHALL correspond one to one with the active parts of the state; a range covering all known values
SHALL leave out only movies whose value is unknown; and a drill-down merged into a scope SHALL never
match a movie outside the scope. The generated cases SHALL be the same on every run, and a failure
SHALL report the seed and the filter state so the case can be replayed.

#### Scenario: A filter state that doesn't survive the address
- **WHEN** a change to the address encoding makes some generated filter state read back differently
- **THEN** the unit run fails and prints the seed and that filter state

#### Scenario: A drill-down that widens the scope
- **WHEN** a change to the drill-down merge lets the merged filters match a movie the scope excludes
- **THEN** the unit run fails and prints the seed, the scope and the drill-down

#### Scenario: Replaying a failure
- **WHEN** the filter properties run with a reported seed
- **THEN** the same filter state and movies are generated and the same check fails

### Requirement: Every source file is tracked for review
The project SHALL have a check that compares the source files in the repository (application, server, scripts and test code, tracked or new but not ignored) with the modules named in the bug backlog's per-module review tracker. It SHALL report every source file that no tracker row names, and every tracker row (not marked retired) whose file no longer exists. A row MAY name several files or a wildcard pattern. The check SHALL run in CI and report its findings in the job log and summary, and SHALL NOT fail the run: a new file may wait for the next review batch.

#### Scenario: A new file without a tracker row
- **WHEN** a change adds a source file and no tracker row names it
- **THEN** the check lists that file as untracked, and CI still passes

#### Scenario: A tracker row whose file is gone
- **WHEN** a file named by a tracker row that is not marked retired is deleted or renamed
- **THEN** the check lists that row's path as gone

#### Scenario: Retired rows and wildcard rows
- **WHEN** a tracker row's path is marked retired, or a row names a wildcard pattern that matches a source file
- **THEN** the retired path is not reported as gone, and the matched file is not reported as untracked

### Requirement: CI runs pinned action code and proposes updates
Every action a CI workflow uses SHALL be referenced by a full commit SHA, with its release tag noted beside it. An automated update service SHALL propose npm and action updates weekly, grouping minor and patch updates.

#### Scenario: Action referenced by a tag
- **WHEN** a workflow step uses an action by a tag or branch name instead of a commit SHA
- **THEN** the CI configuration check fails and names the step

#### Scenario: Weekly updates are configured
- **WHEN** the repository's update configuration is read
- **THEN** it schedules weekly npm and GitHub Actions updates with minor and patch updates grouped

### Requirement: CI runs are bounded
Every CI job SHALL have a time limit. A newer push to the same pull request SHALL cancel that pull request's running CI run; runs for the main branch SHALL NOT be cancelled.

#### Scenario: Job without a time limit
- **WHEN** a CI job has no time limit
- **THEN** the CI configuration check fails and names the job

#### Scenario: Superseded pull-request run
- **WHEN** a pull request receives a new push while its previous CI run is still going
- **THEN** the previous run is cancelled, while a run for a push to main always finishes

### Requirement: Local and CI use one Node version
The Node version SHALL be pinned in one file that CI reads; the package SHALL require at least that version, and installing with an older Node SHALL fail.

#### Scenario: CI Node version
- **WHEN** a CI job sets up Node
- **THEN** it takes the version from the pin file, not a version written in the workflow

#### Scenario: Too old Node at install
- **WHEN** a contributor runs `npm install` with a Node older than the pinned version
- **THEN** the install fails and names the required version

### Requirement: Compiler settings catch more mistakes
The TypeScript projects SHALL target a current language level (the app and tests ES2022, the server ES2023), SHALL require an explicit marker on class members that override a base member, SHALL keep type-only imports distinct in the browser and test code, and SHALL make the server code check array and record reads for missing entries.

#### Scenario: Override without its marker
- **WHEN** a class component method that overrides a base method lacks the override marker
- **THEN** the type-check fails

#### Scenario: Unchecked read in server code
- **WHEN** server code passes an array element on without handling a missing entry
- **THEN** the server type-check fails

#### Scenario: A setting is dropped
- **WHEN** one of these compiler settings is removed from its project
- **THEN** the configuration check fails and names the project and the setting

### Requirement: The server build includes its files without a hand-kept list
Every TypeScript file of the server, outside its tests and build output, SHALL be type-checked and built without being listed by name.

#### Scenario: New server module
- **WHEN** a developer adds a new TypeScript file to the server folder or its routes folder
- **THEN** it is type-checked and built without editing the server's compiler configuration

### Requirement: One command runs the static checks
A single command SHALL run lint, every type-check and the spec and review-tracker checks in that order, stopping at the first failure, and SHALL NOT run test suites.

#### Scenario: Lint error before a push
- **WHEN** a developer runs the static-check command with a lint error in the tree
- **THEN** it fails at the lint step and runs none of the later checks

### Requirement: Stopping the dev command stops both servers
The development command SHALL run the web and API servers as one unit: when the developer stops it (including by closing its terminal), when either server exits, or when the API server never starts listening, both servers and every process they started SHALL stop, leaving their ports free. A stop by the developer SHALL give the servers time to finish work in progress, such as queued catalogue writes, before forcing them.

#### Scenario: Ctrl+C
- **WHEN** the developer presses Ctrl+C in the terminal running the development command
- **THEN** both servers and their child processes stop and ports 3000 and 5000 are free

#### Scenario: One server fails to start
- **WHEN** the API server exits during start-up
- **THEN** the web server is stopped too and the command exits with a failure, the API's error still on screen

### Requirement: Server tests don't depend on the template
The server tests SHALL build every catalogue fixture in code. The committed template file SHALL be read by the tests only to check its header against the application's new-file header.

#### Scenario: Editing a template row
- **WHEN** a sample row's values in the committed template change
- **THEN** the server tests' outcomes don't change

### Requirement: End-to-end runs make no poster requests to the network
During an end-to-end run, every request to the TMDB image host SHALL be answered locally with a stub image unless the test routes it itself.

#### Scenario: Catalogue with TMDB poster URLs
- **WHEN** an e2e test shows rows whose `Poster URL` points at the TMDB image host
- **THEN** the images load from the local stub and no request reaches the network

### Requirement: The README's mechanical facts are checked
The unit tests SHALL fail when the README names an `npm run` script `package.json` lacks, when a version badge's number doesn't start the version `package.json` declares (`19` matches `^19.0.0`, `6.7` doesn't match `^6.8.0`), when its Node.js requirement differs from `engines.node`, or when the README, `.env.example` and the server's reads name different environment variables (apart from listed exceptions, each with a reason).

#### Scenario: Script renamed
- **WHEN** a script is renamed in `package.json` and the README still names the old one
- **THEN** the unit tests fail, naming the script

#### Scenario: New server variable
- **WHEN** the server starts reading a new environment variable that neither the README nor `.env.example` lists
- **THEN** the unit tests fail, naming the variable and where it is missing

#### Scenario: Node bump
- **WHEN** `engines.node` changes and the README's Node.js line doesn't
- **THEN** the unit tests fail

### Requirement: The release version is consistent
The unit tests SHALL fail when the newest released version in `CHANGELOG.md` differs from `package.json` `version`, when released versions don't strictly decrease down the file, or when `[Unreleased]` is not the first section.

#### Scenario: Version bumped in one place
- **WHEN** `package.json` `version` is bumped without a matching CHANGELOG entry
- **THEN** the unit tests fail, naming both versions

#### Scenario: Entries out of order
- **WHEN** a CHANGELOG entry is placed below an older version
- **THEN** the unit tests fail, naming the out-of-order versions
