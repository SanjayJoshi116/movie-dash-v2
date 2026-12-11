## ADDED Requirements

### Requirement: An open movie has its own address
On the Movies page, opening a movie's details SHALL add a `movie` parameter with its Movie ID to the address, next to the filters and sort, as a new browser history entry. Opening an address with a `movie` parameter SHALL open that movie's details once the catalogue is loaded, with the address's filters and sort applied behind it. Closing the details SHALL remove the parameter: Back SHALL close details opened on this page, and closing details that came with the address SHALL replace the entry without the parameter. A `movie` value not in the catalogue SHALL show a "Movie not found" notice and the parameter SHALL be removed. The `movie` parameter SHALL NOT count as a filter.

#### Scenario: Back closes the drawer
- **WHEN** the user opens a movie from the table and presses Back
- **THEN** the drawer closes and the Movies page stays with its filters

#### Scenario: Reload with an open movie
- **WHEN** the user opens a movie, filtered by genre Drama, and reloads the page
- **THEN** the Drama filter is applied and the same movie's details are open

#### Scenario: Unknown movie id
- **WHEN** the user opens `/movies?movie=999999999` and no movie has that id
- **THEN** a "Movie not found" notice is shown and the address has no `movie` parameter

#### Scenario: Movie parameter alone restores session filters
- **WHEN** the session has a saved genre filter and the user opens `/movies?movie=<id>`
- **THEN** the saved filter is applied and the movie's details are open

### Requirement: Movie names open in a new tab on request
The movie name in each table row and grid card SHALL be a link to that movie's address. A plain click SHALL open the details on the page; a middle-click or a modifier click SHALL leave the browser's default (open in a new tab or window) and SHALL NOT open the details on the current page.

#### Scenario: Ctrl-click a name
- **WHEN** the user Ctrl-clicks a movie name in the table
- **THEN** the browser opens the movie's address in a new tab and the current page's drawer stays closed

### Requirement: Drawer details drill down
The details drawer SHALL present the director, each genre, each actor, the production company, each production country and each keyword as controls that open the Movies page filtered to exactly that value, as a new history entry, from both the Movies page and the Dashboard. Blank values SHALL produce no control.

#### Scenario: More by this director
- **WHEN** the user opens a movie directed by Christopher Nolan and activates "Christopher Nolan" in the drawer
- **THEN** the Movies page shows only Christopher Nolan's films, with a Director chip, and the drawer is closed

#### Scenario: From the Dashboard
- **WHEN** the user opens a recent release on the Dashboard and activates one of its genres
- **THEN** the Movies page opens filtered to that genre, and Back returns to the Dashboard

### Requirement: Step through movies in the drawer
On the Movies page the details drawer SHALL offer Previous and Next controls, also bound to the ←/→ keys while focus is not in a text field, that open the neighbouring movie in the list's on-screen order (search, filters and sort applied, across pages), and SHALL show the movie's position ("12 of 42"). Stepping SHALL replace the address's `movie` value without adding a history entry. Previous SHALL be disabled on the first movie and Next on the last. When the open movie isn't in the current list, the controls and the position SHALL be hidden.

#### Scenario: Next in a sorted list
- **WHEN** the list is sorted by rating descending and the user opens the first movie and presses Next
- **THEN** the drawer shows the second-highest-rated movie, the header reads "2 of N", and one Back closes the drawer

#### Scenario: Keyboard
- **WHEN** focus is in the drawer and the user presses →
- **THEN** the next movie opens
