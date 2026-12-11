## ADDED Requirements

### Requirement: Unknown values sort last
When the movie list is sorted by a field, movies whose value for that field is unknown or blank SHALL come after every movie with a known value, whether the sort is ascending or descending. Unknown follows the catalogue's rules: a vote of 0 or less, a runtime of 0 or less, a missing or unparseable year, ID or release date, and a blank text field. Movies with equal or unknown values SHALL keep their catalogue order relative to each other.

#### Scenario: Ascending rating
- **WHEN** the catalogue has unrated movies and the user sorts by rating, lowest first
- **THEN** the first movie shown has the lowest known rating and every unrated movie comes after the last rated one

#### Scenario: Descending release date
- **WHEN** some movies have no release date and the user sorts by release date, newest first
- **THEN** the undated movies come last

#### Scenario: Blank director
- **WHEN** a movie has no director and the user sorts by director in either direction
- **THEN** that movie comes after every movie with a director

### Requirement: Text sorts compare numbers inside names naturally
Sorting by a text field SHALL compare runs of digits by their numeric value and SHALL ignore case and accents, so "Part 2" comes before "Part 10" and "Élite" sorts among the E's. Leading articles SHALL NOT be skipped.

#### Scenario: Numbered sequels
- **WHEN** the catalogue has "Saw 10" and "Saw 2" and the user sorts by name ascending
- **THEN** "Saw 2" comes before "Saw 10"

### Requirement: Table and grid share one remembered sort
The table and the grid SHALL offer the same sort fields and SHALL show the same sort: a sort chosen in one view SHALL apply when the user switches to the other. The sort SHALL be part of the Movies page's address (a `sort` parameter naming the field and direction), changing it SHALL NOT add a browser history entry, and it SHALL be saved for the session with the filters: opening the Movies page without parameters SHALL restore the session's sort. An invalid `sort` value SHALL be ignored (default order). Export SHALL follow the shared sort.

#### Scenario: Switch views
- **WHEN** the user sorts the table by Vote Avg descending and switches to the grid
- **THEN** the grid's sort control shows rating, descending, and the cards are in that order

#### Scenario: Leave and come back
- **WHEN** the user sorts the grid by runtime, goes to Stats and returns to Movies with the navigation link
- **THEN** the list is still sorted by runtime

#### Scenario: Reload and bookmark
- **WHEN** the user sorts by year ascending with a genre filter and reloads the page
- **THEN** the address contains the sort and the genre, and both are applied after the reload

#### Scenario: Invalid sort value
- **WHEN** the user opens `/movies?sort=banana&genre=Drama`
- **THEN** Drama films are shown in the default order

#### Scenario: Sorting adds no history
- **WHEN** the user arrives on Movies from the Dashboard, changes the sort twice and presses Back once
- **THEN** the browser returns to the Dashboard
