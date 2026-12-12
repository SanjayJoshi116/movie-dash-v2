## ADDED Requirements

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
