## ADDED Requirements

### Requirement: Cast, country, company and keyword filters
The Filters drawer SHALL offer Actor, Country, Company and Keyword filters beside Language, Genre and Director. Each offers every distinct name found in its catalogue column (`Actors/Actresses`, `Production Country`, `Production Company`, `Keywords/Tags`), where a cell holding several comma-separated names contributes each name separately, and each picker SHALL be searchable by typing. A movie matches such a filter when its column holds a selected name; a movie whose column is empty or missing SHALL NOT match an active filter on it. Each selected name SHALL show as a removable chip.

#### Scenario: Filter by an actor
- **WHEN** the user selects "Tom Hanks" in the Actor filter
- **THEN** exactly the movies whose cast lists Tom Hanks are shown, and a "Actor: Tom Hanks" chip appears

#### Scenario: Co-production counts for each country
- **WHEN** a movie's production countries are "United Kingdom, United States of America" and the user selects "United Kingdom" in the Country filter
- **THEN** that movie is listed

#### Scenario: Empty keywords never match
- **WHEN** the user selects a keyword and a movie has no keywords
- **THEN** that movie is not listed

### Requirement: Match all of several values
The Genre, Actor, Country, Company and Keyword filters SHALL each offer a choice between matching any selected value (the default) and matching all of them. With "all", a movie SHALL be listed only if it has every selected value. The filter's chips SHALL say which mode applies when "all" is chosen, and the choice SHALL be kept with the other filters (session, address). The choice SHALL make no difference while fewer than two values are selected.

#### Scenario: Action and Comedy
- **WHEN** the user selects the genres Action and Comedy and chooses "all"
- **THEN** only movies whose genres include both Action and Comedy are listed, and the chips say "all of"

#### Scenario: Default is any
- **WHEN** the user selects the genres Action and Comedy without changing the mode
- **THEN** movies with either genre are listed

### Requirement: Filter options show what each choice returns
Each option of a list filter in the Filters drawer SHALL show how many movies would be listed if it were chosen, counting with every other active filter and the search applied. In "all" mode the count SHALL also include the filter's own selected values. An option whose count is zero SHALL be disabled unless it is already selected, so it can always be removed. Options SHALL stay in their usual order.

#### Scenario: Counts follow other filters
- **WHEN** the year filter is 2010–2015 and the user opens the Genre picker
- **THEN** each genre shows the number of 2010–2015 movies with that genre

#### Scenario: Dead option disabled
- **WHEN** no movie matching the active filters has the genre Western
- **THEN** the Western option shows 0 and cannot be selected

#### Scenario: Selected option stays removable
- **WHEN** Western is selected and another filter change leaves it with 0 movies
- **THEN** Western stays selected, its chip is shown, and it can still be deselected in the picker

### Requirement: Filter by missing data
The Filters drawer SHALL offer a Missing data filter with the options poster, director, runtime, rating and release date. A movie SHALL match an option when that value is unknown in the catalogue: a blank poster address, a blank director, a runtime of zero or less or unreadable, a rating of zero or less or unreadable, or a blank release date. Selecting several options SHALL list movies missing any of them. Each selected option SHALL show as a removable chip, such as "Missing: Poster".

#### Scenario: Movies without a poster
- **WHEN** the user selects "Poster" in the Missing data filter
- **THEN** exactly the movies with a blank poster address are listed

#### Scenario: Unrated counts as missing rating
- **WHEN** a movie's vote average is 0 and the user selects "Rating" in the Missing data filter
- **THEN** that movie is listed

## MODIFIED Requirements

### Requirement: A filtered view has its own address
The Movies page's address SHALL always reflect its current filters: each active filter (search text once it applies, languages, genres, directors, actors, countries, companies, keywords, missing data, the match-all choices, and the year, rating, runtime and revenue ranges) appears as a query parameter, and an unfiltered page has no filter parameters. The parameter names already in use (`q`, `lang`, `genre`, `director`, `year`, `vote`, `runtime`, `revenue`) SHALL NOT change. Changing filters SHALL update the address without adding a browser history entry. Opening an address with filter parameters SHALL show exactly those filters, in a new tab as well, and they then become the session's saved filters. Opening the Movies page without filter parameters SHALL restore the filters saved in the current session, if any, and the address SHALL then show them. A filter parameter with an invalid value SHALL be ignored, leaving that filter at its default, while the other parameters still apply.

#### Scenario: Bookmark a filtered view
- **WHEN** the user filters by genre Drama and years 2010–2015, bookmarks the page, and later opens the bookmark in a new tab
- **THEN** the Movies page shows Drama films from 2010–2015 with those chips

#### Scenario: Bookmark with the new filters
- **WHEN** the user filters by actor Tom Hanks, genres Action and Comedy in "all" mode and missing poster, bookmarks the page, and later opens the bookmark in a new tab
- **THEN** the same filters, match mode and chips are shown

#### Scenario: Bookmark from before the new filters
- **WHEN** the user opens an address saved before this change, such as `/movies?genre=Drama&year=2010-2015`
- **THEN** it shows the same filters as before, with genres in "any" mode

#### Scenario: Editing filters adds no history
- **WHEN** the user arrives on the Movies page from the Dashboard, applies three filters one after another, and presses Back once
- **THEN** the browser returns to the Dashboard

#### Scenario: New tab without parameters
- **WHEN** the user opens `/movies` in a new tab
- **THEN** no filters are applied and the address has no filter parameters

#### Scenario: Invalid parameter
- **WHEN** the user opens `/movies?genre=Drama&year=banana`
- **THEN** the genre filter is Drama, the year filter is unset, and the page loads normally

#### Scenario: Unknown missing-data option
- **WHEN** the user opens `/movies?missing=poster&missing=banana`
- **THEN** the missing-data filter is poster only and the page loads normally

#### Scenario: Storage blocked
- **WHEN** site storage is blocked and the user reloads a filtered Movies page
- **THEN** the filters are still applied, taken from the address
