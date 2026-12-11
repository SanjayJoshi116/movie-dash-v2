## ADDED Requirements

### Requirement: Movie details show every stored field
The details drawer SHALL show each non-blank stored value of the movie: besides the fields it already shows, Box Office Revenue, Budget, Tagline, Overview, Original Title (only when it differs from the name), Collection, Writer, Music Director, Certification, Spoken Languages, Keywords (one tag each) and Streaming (IN), and the day the movie was added (Date Added). Any other non-blank column of the catalogue file that no view reads SHALL be listed under "Other fields" with its column name as the label. A blank value SHALL be left out rather than shown as an empty row. The drawer SHALL NOT show a computed profit or return figure.

#### Scenario: Imported movie with extended columns
- **WHEN** the user opens the details of a movie whose row has an overview, a writer, keywords "heist, time travel" and a certification "UA (IN)"
- **THEN** the drawer shows the overview, the writer, two keyword tags and the certification

#### Scenario: Original title equal to the name
- **WHEN** a movie's Original Title equals its Name
- **THEN** the drawer doesn't show an Original Title row

#### Scenario: Hand-added column
- **WHEN** the catalogue file has an extra "Notes" column and a movie's Notes value is "Watched twice"
- **THEN** the drawer lists "Notes: Watched twice" under "Other fields"

#### Scenario: Older row without extended columns
- **WHEN** a movie's row has none of the extended columns
- **THEN** the drawer shows the fields it has and no empty rows or "Other fields" section

### Requirement: A single movie's money values distinguish unknown from zero
The drawer SHALL show Box Office Revenue and Budget formatted as money when greater than 0, and as "Unknown" when 0, negative or not a number.

#### Scenario: Revenue unknown
- **WHEN** a movie's Box Office Revenue is 0 and its Budget is 63000000
- **THEN** the drawer shows revenue "Unknown" and the budget as an amount of money, not "$0" or "Unknown"

### Requirement: Outbound movie links are validated
The drawer SHALL offer links to the movie's TMDB page (when the Movie ID is a positive whole number), its IMDb page (only when the IMDb ID is `tt` followed by digits) and its trailer (only when the Trailer URL is a `https://www.youtube.com/watch?v=` address). Each link SHALL open in a new tab without giving the new page access to the app (`noopener noreferrer`). A value that doesn't match its pattern SHALL produce no link, so a hand-edited cell can never become a script or arbitrary-site link.

#### Scenario: Links for an imported movie
- **WHEN** a movie has Movie ID 603, IMDb ID tt0133093 and a YouTube trailer URL
- **THEN** the drawer links to `https://www.themoviedb.org/movie/603`, `https://www.imdb.com/title/tt0133093/` and the trailer, each opening a new tab

#### Scenario: Hand-edited trailer value
- **WHEN** a movie's Trailer URL is `javascript:alert(1)` or `https://example.com/x`
- **THEN** the drawer shows no trailer link
