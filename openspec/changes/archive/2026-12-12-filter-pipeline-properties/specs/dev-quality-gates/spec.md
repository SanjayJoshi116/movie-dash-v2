## ADDED Requirements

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
