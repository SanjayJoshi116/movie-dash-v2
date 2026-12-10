# dashboard-layout Specification

## Purpose

Defines the Dashboard page's visual structure and hierarchy — how its sections are organized and which metrics are emphasized — built on top of the shared design-system tokens, while preserving its existing data-driven behavior and drill-down navigation.

## Requirements

### Requirement: Dashboard section structure
The Dashboard SHALL present its content in four visually distinct sections, in this order: Overview, Highlights, Trends & Breakdown, Explore More. Each section SHALL be visually separated from the others (using the shared design-system spacing/typography) so a user can identify section boundaries without reading every label.

#### Scenario: Sections render in order
- **WHEN** the Dashboard loads with at least one movie in the dataset
- **THEN** the Overview, Highlights, Trends & Breakdown, and Explore More sections are present in that order

### Requirement: Primary metric visual emphasis
Within the Overview section, the total movie count SHALL be visually emphasized as the primary metric, distinguishable from the secondary metrics (average rating, average runtime, total box office) shown alongside it.

#### Scenario: Total movies is visually primary
- **WHEN** the Overview section renders
- **THEN** the total movie count is styled with greater visual weight (e.g. size or emphasis) than the average rating, average runtime, and total box office metrics

### Requirement: Empty dataset state preserved
When the movie dataset is empty, the Dashboard SHALL show an empty-state message with a call-to-action to the Movies page instead of rendering stat cards, highlights, or charts with zero/placeholder values.

#### Scenario: No movies in dataset
- **WHEN** the Dashboard loads and the dataset contains zero movies
- **THEN** the page shows an empty-state message and a call-to-action button that navigates to the Movies page, and does not render the Overview/Highlights/Trends sections

### Requirement: Drill-down navigation preserved
Interactive elements that navigate elsewhere on click (highlight cards, chart elements in the year trend/genre/rating charts, recent-release list items, and every stat card) SHALL navigate to the destination below with the same preset filters or drill-down state. Each of the four stat cards SHALL be clickable and lead to the Stats tab that explains its figure: Total Movies to Overview, Average Rating to Ratings, Average Runtime to Runtime, Total Box Office to Box Office.

#### Scenario: Genre chart click still filters Movies
- **WHEN** the user clicks a genre segment in the Genre Breakdown chart
- **THEN** the app navigates to the Movies page pre-filtered to that genre, unchanged from prior behavior

#### Scenario: Highlight card click still opens movie detail
- **WHEN** the user clicks a Highlight card (Top Rated, Most Voted, or Newest Release) that has a movie
- **THEN** the movie detail drawer opens for that movie

#### Scenario: Rating bucket click filters Movies by inclusive vote range
- **WHEN** the user clicks a bar in the Rating Distribution chart (half-open bucket `[min, max)`)
- **THEN** the app navigates to the Movies page with a vote filter of `[min, max − 0.001]` (the last bucket's upper bound is 10), so the filtered list matches the bar's count

#### Scenario: Year trend click filters Movies to that year
- **WHEN** the user clicks a point in the release-year trend chart
- **THEN** the app navigates to the Movies page with the release year range set to that single year

#### Scenario: Recent release click opens movie detail
- **WHEN** the user clicks an item in the Recent Releases list
- **THEN** the movie detail drawer opens for that movie

#### Scenario: Total box office opens Box Office analytics
- **WHEN** the user clicks the Total Box Office stat card
- **THEN** the app navigates to the Stats page with the Box Office tab active (`/stats?tab=boxoffice`)

#### Scenario: Total movies opens the Stats overview
- **WHEN** the user clicks the Total Movies stat card
- **THEN** the app navigates to the Stats page with the Overview tab active (`/stats?tab=overview`)

#### Scenario: Average rating opens Ratings analytics
- **WHEN** the user clicks the Average Rating stat card
- **THEN** the app navigates to the Stats page with the Ratings tab active (`/stats?tab=ratings`)

#### Scenario: Average runtime opens Runtime analytics
- **WHEN** the user clicks the Average Runtime stat card
- **THEN** the app navigates to the Stats page with the Runtime tab active (`/stats?tab=runtime`)

#### Scenario: Stat cards work from the keyboard
- **WHEN** a keyboard user focuses any stat card and presses Enter or Space
- **THEN** the same navigation happens as on a click

#### Scenario: Other slice is not a drill-down target
- **WHEN** the user clicks the "Other" segment of the Genre Breakdown chart
- **THEN** no navigation occurs and the segment shows no pointer cursor

### Requirement: Unknown values are not shown as real values
Dashboard figures SHALL treat unknown values the way the rest of the application does: revenue of 0 or less is unknown and SHALL NOT count toward Total Box Office; a vote average of 0 or a missing one means unrated. An unrated movie SHALL be labelled as not rated instead of showing a rating of 0. An average with no known values SHALL be shown as a placeholder dash, not as 0.

#### Scenario: Negative revenue row
- **WHEN** one movie's Box Office Revenue is -1000000 and the others are positive
- **THEN** Total Box Office equals the sum of the positive revenues, matching the Box Office tab

#### Scenario: Unrated recent release
- **WHEN** the newest movie has a vote average of 0
- **THEN** its Recent Releases entry shows "Not rated", not "⭐ 0"

#### Scenario: No rated movies
- **WHEN** no movie in the catalogue has a vote average above 0
- **THEN** the Average Rating card shows "—" with no "/ 10" suffix

### Requirement: Details failing to load don't break the Dashboard
If the movie details panel fails to load when the user opens it, the Dashboard SHALL stay on screen, the user SHALL be told the details couldn't be opened, and opening details again SHALL retry the load without a page reload. The message SHALL also offer to reload the page, for browsers that keep a failed download cached. Only a failed download of the panel SHALL be reported this way: an error raised while the loaded panel renders SHALL be shown by the page's error view, not as a load failure.

#### Scenario: Network drops before first open
- **WHEN** the details panel's code fails to download and the user clicks a highlight card
- **THEN** the Dashboard stays visible with a message that the details couldn't be opened

#### Scenario: Retry after the network returns
- **WHEN** the network is back and the user clicks the highlight card again
- **THEN** the details panel opens for that movie

#### Scenario: Reload offered
- **WHEN** the details couldn't be opened and the user chooses to reload the page from the message
- **THEN** the page reloads

#### Scenario: Panel crashes after loading
- **WHEN** the details panel's code has downloaded and the panel throws an error while showing a movie
- **THEN** the page's error view is shown, not the "details couldn't be opened" message

### Requirement: Most Voted highlight
The Highlights section SHALL show a "Most Voted" card in place of "Most Popular": the movie with the highest vote count, with that count as its detail (for example "36,110 votes"; "1 vote" for one). Popularity scores SHALL NOT be used to pick a highlight, because they are recorded at import time and aren't comparable across rows. When two movies share the highest count, the one earlier in the catalogue SHALL be shown. When no movie has a vote count above 0, the card SHALL show that there is no data.

#### Scenario: Highest vote count wins
- **WHEN** the catalogue holds a recently imported film with a high popularity score and 2,000 votes, and an older film with a low popularity score and 36,110 votes
- **THEN** the Most Voted card shows the older film with "36,110 votes"

#### Scenario: Tie keeps catalogue order
- **WHEN** the two films with the most votes have the same count
- **THEN** the card shows the one that comes first in the catalogue

#### Scenario: No votes recorded
- **WHEN** every movie's vote count is 0 or missing
- **THEN** the Most Voted card shows "No data" and isn't clickable

### Requirement: Future releases don't lead the Dashboard
A movie whose release date is after today (the viewer's local date) SHALL NOT be shown as Newest Release or in Recent Releases. The release-year trend SHALL end at the current year when the catalogue contains later release years, still spanning ten continuous years. Future-dated movies SHALL still count toward Total Movies and the other figures.

#### Scenario: Announced film imported
- **WHEN** the catalogue holds a film released last month and an announced film dated next year
- **THEN** Newest Release shows last month's film, and the announced film is not in Recent Releases

#### Scenario: Trend stops at the current year
- **WHEN** the latest release year in the catalogue is two years after the current year
- **THEN** the release trend's last year is the current year and its title spans the ten years ending there

#### Scenario: Released today
- **WHEN** a film's release date is today
- **THEN** it can be shown as Newest Release

#### Scenario: Future films still counted
- **WHEN** the catalogue holds 10 films, one of them dated next year
- **THEN** Total Movies shows 10

#### Scenario: Only future films are dated
- **WHEN** every dated film in the catalogue is dated after today
- **THEN** Newest Release shows "No data" and Recent Releases shows its empty message ("No released movies yet")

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
