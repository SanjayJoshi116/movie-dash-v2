## ADDED Requirements

### Requirement: Main views pass automated accessibility checks
The end-to-end suite SHALL scan, in both the dark and light themes:
- the Dashboard;
- the Movies page in table view, in grid view, with a movie's details drawer open, with the filters drawer open, and with the Add Movie dialog open;
- each Stats tab.

The scans SHALL use automated WCAG 2.1 level A and AA rules. The suite SHALL fail on any violation rated serious or critical, unless it matches an entry in a reviewed allowlist. Each allowlist entry SHALL name the rule, the element it applies to and the reason, and refer to a logged bug or an accepted limitation.

#### Scenario: Clean view
- **WHEN** the accessibility scan runs on the Dashboard in the light theme
- **THEN** it reports no serious or critical violations and the test passes

#### Scenario: Contrast regression
- **WHEN** a change makes navigation text fail colour contrast on the light theme
- **THEN** the scan for that view fails, naming the rule and the element

#### Scenario: Allowlisted exception
- **WHEN** a violation matches an allowlist entry's rule and element
- **THEN** it does not fail the scan, and the allowlist entry states why it is accepted

#### Scenario: Stale allowlist entry
- **WHEN** an allowlist entry matches no violation in any scan
- **THEN** the suite reports it, so fixed exceptions are removed
