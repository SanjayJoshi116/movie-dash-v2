## MODIFIED Requirements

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

## ADDED Requirements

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
