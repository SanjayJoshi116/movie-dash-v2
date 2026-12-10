## ADDED Requirements

### Requirement: Last Added highlight
The Highlights section SHALL include a "Last Added" card showing the movie most recently added to the catalogue, which is the catalogue's last row. Its detail SHALL be the date the movie was added, in the app's DD-MM-YYYY format, when the row records one; otherwise it SHALL read "Latest in catalogue". Clicking the card SHALL open the movie detail drawer for that movie, like the other highlight cards.

#### Scenario: Film just imported
- **WHEN** a film released in 1994 is imported on 2026-12-10
- **THEN** the Last Added card shows that film with "10-12-2026"

#### Scenario: Row without an added date
- **WHEN** the catalogue's last row has no added date (a row from before the app recorded one, or a hand edit)
- **THEN** the Last Added card shows that movie with "Latest in catalogue"

#### Scenario: Last Added opens details
- **WHEN** the user clicks the Last Added card
- **THEN** the movie detail drawer opens for that movie

### Requirement: Pick something to watch
The Highlights section SHALL offer a "Pick something to watch" button that opens the movie detail drawer on a randomly chosen movie that is rated 7 or higher, already released (not dated after today) and passes the same vote-count rule as Top Rated. Pressing it again SHALL pick a different movie whenever more than one qualifies. The button SHALL NOT be shown when no movie qualifies.

#### Scenario: Pick opens a qualifying film
- **WHEN** the user presses "Pick something to watch"
- **THEN** the detail drawer opens on a movie rated 7 or higher that is already released

#### Scenario: Pressing again changes the pick
- **WHEN** at least two movies qualify and the user presses the button twice
- **THEN** the second press opens a different movie than the first

#### Scenario: Nothing qualifies
- **WHEN** no movie in the catalogue is rated 7 or higher
- **THEN** the button is not shown

#### Scenario: Unreleased films are never picked
- **WHEN** the only movie rated 7 or higher is dated after today
- **THEN** the button is not shown
