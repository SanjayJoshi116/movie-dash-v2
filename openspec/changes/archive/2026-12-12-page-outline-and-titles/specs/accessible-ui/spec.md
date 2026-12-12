## ADDED Requirements

### Requirement: Every page has one top-level heading
Each page (Dashboard, Movies, Stats, Page not found) SHALL have exactly one level-1 heading, its page title, and the headings below it SHALL NOT skip a level: Dashboard section titles at level 2 and the card titles inside a section at level 3, Stats chart card titles at level 2. The page title's visual size SHALL stay as it is.

#### Scenario: Jump to the top-level heading
- **WHEN** a screen-reader user on any page moves to the first level-1 heading
- **THEN** it is the page title, and the page has no other level-1 heading

#### Scenario: Stats chart cards follow the page title
- **WHEN** a screen-reader user lists the headings of a Stats tab
- **THEN** the page title is at level 1 and every chart card title at level 2

#### Scenario: The scan checks for the top-level heading
- **WHEN** the automated accessibility scan runs on a main view whose page has no level-1 heading
- **THEN** the scan fails and names the missing heading

### Requirement: The browser tab title names what is open
The browser tab title SHALL start with what the address names beyond the page: the open movie's name (with its release year when known) while its details are open on the Movies page, and the active tab's name on the Stats page, followed by the page name and the app name. With nothing open it SHALL be the page name and the app name.

#### Scenario: Movie details open
- **WHEN** the user opens the details of "Heat" (1995) on the Movies page
- **THEN** the tab title is "Heat (1995) · Movies · MovieDash"

#### Scenario: Stats tab
- **WHEN** the user shows the Ratings tab of the Stats page
- **THEN** the tab title is "Ratings · Statistics Dashboard · MovieDash"

#### Scenario: Details closed
- **WHEN** the user closes the movie details on the Movies page
- **THEN** the tab title is "Movies · MovieDash" again
