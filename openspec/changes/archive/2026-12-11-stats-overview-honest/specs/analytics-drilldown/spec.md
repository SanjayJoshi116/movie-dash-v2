## ADDED Requirements

### Requirement: Stats Overview describes a catalogue, not a watch log
The Stats Overview SHALL present the sum of the scope's runtimes as total runtime, in minutes, hours, days and years, and SHALL NOT describe it as time watched.

#### Scenario: Total runtime card
- **WHEN** the user opens Stats Overview
- **THEN** a "Total runtime" card shows Minutes, Hours, Days and Years, and no label contains "Watched"

### Requirement: Stats summary does not show unknown runtimes as zero
When no movie in scope has a known runtime, the Stats Overview's Average, Longest and Shortest Runtime and the total runtime values SHALL show a placeholder dash instead of 0.

#### Scenario: No known runtime
- **WHEN** every movie in scope has a runtime of 0 or none
- **THEN** the runtime values show "—" with no "mins" suffix

### Requirement: Overview metric cards open what they name
Longest and Shortest Runtime SHALL open the details drawer of the film with that runtime; when several films in scope share it, they SHALL open the Movies page listing those films. Earliest and Latest Release SHALL open the Movies page for that release year, within the Stats scope. A value shown as a placeholder SHALL NOT be operable.

#### Scenario: Single longest film
- **WHEN** one film in scope has the longest runtime and the user activates Longest Runtime
- **THEN** that film's details drawer opens on the Stats page

#### Scenario: Shared shortest runtime
- **WHEN** two films in scope share the shortest runtime of 80 minutes and the user activates Shortest Runtime
- **THEN** the Movies page lists those two films

#### Scenario: Earliest release
- **WHEN** the earliest release in scope is 1954 and the user activates Earliest Release
- **THEN** the Movies page lists the scope's movies released in 1954
