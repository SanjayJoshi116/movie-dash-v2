## ADDED Requirements

### Requirement: Top 10 rows open the film
Each movie in the Stats Top 10 list SHALL open that movie's details drawer on the Stats page. Drill-downs started from that drawer SHALL NOT be limited by the Stats scope.

#### Scenario: Opening a ranked film
- **WHEN** the user activates the first movie of the Top 10 list
- **THEN** that movie's details drawer opens on the Stats page

#### Scenario: Drawer drill-down ignores the scope
- **WHEN** Stats is scoped to 1990–1999 and the user activates the director in an open drawer
- **THEN** the Movies page lists all that director's films, of every year

### Requirement: Top 10 rankings compare like with like
The Top 10 list SHALL offer Highest Rated, Lowest Rated, Most Voted, Longest Runtime, Shortest Runtime, Most Recent and Oldest. Rankings SHALL use only movies whose value is known: unrated movies never appear in a rating ranking, movies with no vote count in Most Voted, movies with an unknown runtime in a runtime ranking. Popularity SHALL NOT be offered as a ranking, since it is recorded at import time and is not comparable across imports. Each value SHALL be shown formatted: a rating to one decimal out of 10, a runtime in whole minutes, a vote count with digit grouping, a date as DD-MM-YYYY. The chosen ranking SHALL be kept when the user leaves Stats and returns in the same tab.

#### Scenario: Lowest Rated
- **WHEN** the user picks Lowest Rated
- **THEN** the list shows the lowest-rated movies among those that meet the vote rule, lowest first, with no unrated movie

#### Scenario: Most Voted
- **WHEN** the user picks Most Voted
- **THEN** the list is ordered by vote count, shown as for example "36,110 votes"

#### Scenario: Formatted rating
- **WHEN** a ranked movie's stored vote average is 7.25
- **THEN** its value reads "7.3 / 10"

#### Scenario: Metric kept
- **WHEN** the user picks Shortest Runtime, opens the Movies page and comes back to Stats Explore
- **THEN** Shortest Runtime is still selected

### Requirement: The heatmap shows shares and drills down
The Decade × Genre heatmap SHALL offer three value modes: the count of movies, the share of the decade's movies, and the share of the genre's movies; cell colour and tooltip SHALL follow the shown mode. Activating a cell with at least one movie SHALL open the Movies page filtered to that genre and decade, within the Stats scope. Cells with no movies SHALL NOT be drill-down targets.

#### Scenario: Share of decade
- **WHEN** the user switches the heatmap to share of decade
- **THEN** each cell's tooltip shows the percentage of that decade's movies that have the genre

#### Scenario: Cell drill-down
- **WHEN** the user clicks the Drama cell of the 1990s holding 14 movies
- **THEN** the Movies page lists the 14 Drama movies released 1990–1999

#### Scenario: Empty cell
- **WHEN** the pointer is over a cell with no movies
- **THEN** it shows no pointer cursor and clicking it does nothing

## MODIFIED Requirements

### Requirement: Top 10 date rankings use known release dates
The Top 10 explorer's "Oldest" and "Most Recent" rankings SHALL include only movies with a known release date or year. They SHALL order them by release date, using the year when the date is missing. "Most Recent" SHALL leave out movies released after today.

#### Scenario: Undated movie
- **WHEN** a movie has neither a release date nor a release year
- **THEN** it does not appear in the "Oldest" or "Most Recent" ranking

#### Scenario: Same-year movies
- **WHEN** two movies were released in the same year on different dates
- **THEN** the one released earlier ranks higher in "Oldest"

#### Scenario: Announced film
- **WHEN** a movie's release date is after today
- **THEN** it does not appear in "Most Recent"
