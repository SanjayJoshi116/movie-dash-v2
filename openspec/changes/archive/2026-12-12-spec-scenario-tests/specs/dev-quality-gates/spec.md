## ADDED Requirements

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
