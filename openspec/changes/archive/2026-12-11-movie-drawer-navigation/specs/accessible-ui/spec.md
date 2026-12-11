## ADDED Requirements

### Requirement: Movie name links keep their names and details
The movie-name control in table rows and grid cards SHALL be a link whose accessible name contains the visible movie name ("View details for <name>"), and in the grid SHALL keep referring to the card's other visible details as its description. Table rows SHALL stay plain rows (no row-level role or tab stop).

#### Scenario: Screen reader on a grid card link
- **WHEN** a screen reader focuses a movie name in the grid
- **THEN** it announces a link "View details for <name>" followed by the card's visible details
