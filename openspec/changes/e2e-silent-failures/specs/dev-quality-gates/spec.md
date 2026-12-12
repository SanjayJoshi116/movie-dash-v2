## ADDED Requirements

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
