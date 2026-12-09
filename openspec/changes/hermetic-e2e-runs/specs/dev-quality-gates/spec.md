## ADDED Requirements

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
