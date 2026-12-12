# movie-browsing Specification

## Purpose

Defines what a user can do on the Movies page: search, filter, sort and page the catalogue in a table or a card grid, open a movie's details and step through the list, export what is shown, and add, refresh or delete movies. It also defines how that state (filters, sort, page, view, the open movie) survives catalogue refreshes, navigation, the address bar and browser storage failures.

## Requirements

### Requirement: Catalogue refresh preserves on-screen state
After the catalogue has loaded once, refreshing it (for example after adding or deleting a movie) SHALL update the displayed data without resetting what the user has open or selected. That includes open dialogs and their contents, the active view, sort order, current page and search text. A full-page loading placeholder SHALL appear only while the catalogue is loading for the first time.

#### Scenario: Import while searching
- **WHEN** the user searches in Add Movie and imports one result
- **THEN** the dialog stays open with the same search results, the imported row is marked as added, and the catalogue behind it includes the new movie

#### Scenario: Delete from page 3
- **WHEN** the user is on page 3 of the table sorted by rating and deletes a movie from the details drawer
- **THEN** the table stays sorted by rating and on page 3, as long as page 3 still exists

### Requirement: Export reflects the current view
Export CSV SHALL output the movies matching the current search and filters, in the order the active view currently shows them. Each row SHALL include every catalogue column.

#### Scenario: Export after sorting
- **WHEN** the user sorts the table by vote average, descending, and exports
- **THEN** the first exported row is the highest-rated matching movie

#### Scenario: First movie lacks a field
- **WHEN** the first matching movie has no poster URL and the user exports
- **THEN** the exported file still has a Poster URL column, filled for the movies that have one

### Requirement: Exported values are safe to open in spreadsheets
Exported cell values that begin with `=`, `+`, `-`, `@`, a tab or a carriage return SHALL be written in a form that spreadsheet applications don't run as a formula. This SHALL apply to header cells as well as data cells. The exported file SHALL declare its UTF-8 encoding so spreadsheet applications show non-ASCII text correctly.

#### Scenario: Formula-like title
- **WHEN** a movie title begins with `=` and the user exports and opens the file in a spreadsheet
- **THEN** the title shows as text and no formula runs

#### Scenario: Formula-like column name
- **WHEN** the catalogue has an extra column whose name begins with `=` and the user exports
- **THEN** the header cell shows as text and no formula runs

#### Scenario: Title with a leading tab
- **WHEN** a movie title begins with a tab followed by `=` and the user exports
- **THEN** the exported cell is written in the same formula-safe form as other formula-like values

#### Scenario: Accented title in Excel
- **WHEN** the export contains "Amélie" and the user opens it in Excel on Windows
- **THEN** the title shows as "Amélie"

### Requirement: Changing filters returns to the first page
Both the table and grid views SHALL show the first page of results whenever the search text or any filter changes.

#### Scenario: Filter change on page 3
- **WHEN** the user is on page 3 of the grid and adds a genre filter
- **THEN** the grid shows page 1 of the filtered results

### Requirement: Range filters apply on release
Range sliders SHALL show their changing value while being dragged, and SHALL apply the resulting filter once, when the user releases the slider. Keyboard adjustment SHALL apply each step.

#### Scenario: Drag the year slider
- **WHEN** the user drags the release year slider across 20 years and releases it
- **THEN** the results update once, to the final range

### Requirement: Restored filters are valid
Filters restored from the current browser session or read from the page's address SHALL be checked before use. A field with an invalid shape SHALL fall back to its default. A restored range SHALL be clamped to the span of the current catalogue data. Filters SHALL still be restored when session storage works but persistent (local) storage is blocked.

#### Scenario: Corrupted saved filters
- **WHEN** the saved filter data has an invalid value for genres
- **THEN** the Movies page loads normally with no genre filter, and the other valid saved filters still apply

#### Scenario: Only local storage blocked
- **WHEN** the browser blocks local storage but allows session storage, and the user reloads the Movies page with a genre filter applied
- **THEN** the genre filter is still applied after the reload

#### Scenario: Address range beyond the data
- **WHEN** the user opens a Movies address whose year range is 1900–2010 and the catalogue spans 1950–2024
- **THEN** the year chip shows 1950–2010 and the address is updated to match

#### Scenario: Address range covering all the data
- **WHEN** the user opens a Movies address whose year range is 1900–2100 and the catalogue spans 1950–2024
- **THEN** no year filter is applied, no year chip is shown, and the year parameter is removed from the address

### Requirement: Preferences degrade gracefully without storage
The application SHALL load and work normally when browser storage is unavailable. Theme and filter preferences then simply aren't remembered. The theme control SHALL offer three settings: follow the system, light and dark. The theme SHALL be saved only when the user chooses light or dark with the theme control; choosing to follow the system SHALL remove the saved choice. While no choice is saved, the theme SHALL follow the operating system's colour-scheme preference, including changes made while the application is open. The theme control's accessible name SHALL state the current setting and what activating it does. A theme change made in one tab SHALL apply to the application's other open tabs without a reload. The saved theme SHALL be stored under a key specific to this application, so other applications served from the same origin neither read nor change it.

#### Scenario: Storage blocked
- **WHEN** the browser blocks site storage
- **THEN** the application loads, the theme control works for the session, and no error is shown

#### Scenario: First visit on a light-mode system
- **WHEN** a first-time visitor's operating system prefers a light colour scheme
- **THEN** the application opens in light theme

#### Scenario: OS preference changes before any choice
- **WHEN** a visitor who has never used the theme control switches their operating system from dark to light, with the application open or before a later visit
- **THEN** the application shows the light theme

#### Scenario: User choice wins over the OS
- **WHEN** the user has chosen dark theme with the control and the operating system later switches to light
- **THEN** the application stays in dark theme, including after a reload

#### Scenario: Back to following the system
- **WHEN** on a dark-mode system the user activates the theme control three times (light, then dark, then follow the system), and the operating system later switches to light
- **THEN** no theme is saved and the application shows the light theme, including after a reload

#### Scenario: Control names its setting
- **WHEN** the theme follows a dark-mode system
- **THEN** the theme control's name says it follows the system and that activating it switches to light mode

#### Scenario: Another open tab
- **WHEN** the application is open in two tabs and the user switches to light theme in one
- **THEN** the other tab shows the light theme without a reload

#### Scenario: Another app on the same origin
- **WHEN** another application served from the same origin stores its own theme setting
- **THEN** this application's theme is unaffected

### Requirement: Clearing the search applies immediately
Typed search text MAY be applied after a short pause. Clearing the search (emptying the box, removing its chip, or Clear all) SHALL apply in the same update as the cleared box and chips: the list SHALL never show results filtered by search text that is no longer in the box, and the views SHALL return to the first page once, not twice.

#### Scenario: Clear all after searching
- **WHEN** the user has searched for a title, then presses Clear all
- **THEN** the full list shows at once, with no interval in which the old search still filters it

#### Scenario: Export right after clearing
- **WHEN** the user clears the search and immediately exports CSV
- **THEN** the export contains the unfiltered list

### Requirement: Drill-down filters are the first filters shown
When the Movies page opens from a drill-down, the drill-down's filters SHALL be the first filters the page renders: the filters saved earlier in the session SHALL NOT be shown first. A drill-down SHALL open the Movies page at an address carrying its filters, as a new browser history entry, so Back returns to the page the drill-down started from. The drill-down's ranges SHALL be clamped to the current data span in the same way as restored filters, and SHALL replace the saved filters for the rest of the session.

#### Scenario: Drill-down after a saved search
- **WHEN** the user searched for a title on the Movies page, went to the Dashboard and clicked a genre bar
- **THEN** the Movies page shows only that genre's movies from its first render, with an empty search box

#### Scenario: Drill-down range beyond the data
- **WHEN** a decade drill-down's year range is 2020–2029 and the latest release year in the catalogue is 2024
- **THEN** the year filter chip shows 2020–2024, as a restored range would

#### Scenario: Drill-down address can be reopened
- **WHEN** the user clicks a genre bar on the Dashboard and reloads the Movies page that opens
- **THEN** the same genre filter is applied after the reload

#### Scenario: Back after a drill-down
- **WHEN** the user drills down from the Stats People tab and presses Back
- **THEN** the Stats page shows the People tab

### Requirement: Malformed catalogue responses show the load error
A successful catalogue response whose body is not a list of movies SHALL be treated as a failed load. On the first load the page SHALL show the load-error view with a retry action. On a later refresh the last loaded data SHALL stay on screen and the refresh error SHALL be shown. The application SHALL NOT show its crash screen for this case.

#### Scenario: HTML returned instead of data
- **WHEN** a proxy answers the first catalogue request with status 200 and an HTML page
- **THEN** the page shows the load-error view with a retry button, not the crash screen

### Requirement: Table sorting follows the displayed values
Sorting a table column SHALL order rows by the value the column displays.

#### Scenario: Language column
- **WHEN** rows have languages de, el and en and the user sorts the Language column ascending
- **THEN** the order is English, German, Greek

### Requirement: Hidden columns don't keep sorting the list
When a sorted column is hidden because the window became narrower, the sort SHALL be cleared, so the rows shown and exported follow the remaining visible order.

#### Scenario: Window narrowed after sorting by Actors
- **WHEN** the user sorts by Actors/Actresses on a wide window, then narrows it until that column is hidden, then exports
- **THEN** the table and the export use the default order, and widening the window again doesn't bring the sort back

### Requirement: Missing fields never crash the movie views
The table, grid, details drawer and Stats tabs SHALL work when a movie lacks a value for any catalogue column, whether its row is short or the catalogue has no such column. A missing value SHALL be treated as blank.

#### Scenario: Row that stops before Genres
- **WHEN** one catalogue row ends before its Genres value and the user opens the grid, sorts the table by Genres and opens that movie's details
- **THEN** each view renders, and the movie shows no genres

### Requirement: Movie details show unknown values as unknown
The details drawer and grid cards SHALL NOT present a blank or unknown value as a real one: a runtime of 0 or less, a vote average of 0 or less, and a blank release date or year SHALL be shown as "—" or left out.

#### Scenario: Unrated movie in the drawer
- **WHEN** the user opens the details of a movie whose vote average is 0
- **THEN** the drawer shows no "⭐ 0" rating tag and no vote colour

#### Scenario: Unknown runtime on a grid card
- **WHEN** a movie's runtime is 0
- **THEN** its grid card doesn't show "0 mins"

### Requirement: Range controls keep bounds the user didn't change
Adjusting one end of a range filter SHALL NOT change the other end. A bound set more precisely than the control's step (for example by a drill-down) SHALL be kept exactly until the user moves that end.

#### Scenario: Rating drill-down, then lower handle moved
- **WHEN** the user drills down into the "2–4" rating bucket (vote range 2–3.999) and then moves the lower Vote Average handle to 2.5
- **THEN** the vote filter is 2.5–3.999, and movies rated exactly 4.0 are still not listed

#### Scenario: Handles dragged past each other
- **WHEN** the vote filter is 2–3.999 and the user drags the lower handle past the upper one, to 5.0
- **THEN** the filter becomes 3.999–5.0: the bound the user didn't move keeps its exact value

#### Scenario: Revenue bound on the order-of-magnitude track
- **WHEN** the revenue filter has an exact lower bound from a drill-down and the user moves only the upper handle on the order-of-magnitude revenue track
- **THEN** the lower bound keeps its exact dollar value, and the upper bound is the dollar amount of the new handle position

### Requirement: Range controls step usefully by keyboard
Each keyboard step on a range filter control SHALL move the value by a meaningful amount for that field. For box office revenue on an order-of-magnitude track a step SHALL multiply or divide the amount by roughly the same factor everywhere on the track (about one hundredth of the track), rounded to a readable amount; on an evenly spaced revenue track a step SHALL be roughly one hundredth of the slider's span, rounded to a readable amount.

#### Scenario: Revenue by keyboard
- **WHEN** the revenue span is $1M–$2.8B and a keyboard user presses Right Arrow on the lower handle
- **THEN** the lower bound moves by a small proportion, to about $1.1M, not by $1 and not by tens of millions of dollars

#### Scenario: Revenue by keyboard near the top
- **WHEN** the revenue span is $1M–$2.8B and a keyboard user presses Left Arrow on the upper handle
- **THEN** the upper bound moves down by a similar proportion, to about $2.6B

### Requirement: Search ignores surrounding whitespace
Leading and trailing spaces in the search text SHALL NOT affect which movies match. Search text that is only whitespace SHALL count as no search: no search chip and no active-filters indicator.

#### Scenario: Pasted title with a trailing space
- **WHEN** the user pastes "The Matrix " (with a trailing space) into the search box
- **THEN** the same movies are listed as for "The Matrix"

#### Scenario: Only a space typed
- **WHEN** the user types a single space into the empty search box
- **THEN** every movie is still listed and no "Search:" chip appears

### Requirement: Missing catalogue columns never crash filtering
Filtering SHALL work when the catalogue lacks a column a filter reads. A movie with no value for the filtered field SHALL simply not match that filter.

#### Scenario: Saved genre filter, no Genres column
- **WHEN** the session has a saved genre filter and the catalogue file has no Genres column
- **THEN** the Movies page loads, lists no movies for that filter, and shows the genre chip so it can be removed

### Requirement: Export filename says whether it is filtered
The exported file's name SHALL include "filtered" only when a search or filter is active.

#### Scenario: No filters
- **WHEN** no search or filter is active and the user exports CSV
- **THEN** the file is named `movies-<count>.csv`

#### Scenario: Genre filter active
- **WHEN** a genre filter is active and the user exports CSV
- **THEN** the file is named `movies-filtered-<count>.csv`

### Requirement: Language filter is searchable by name
Typing in the Filters drawer's language picker SHALL match the language names it shows, not only the stored language codes.

#### Scenario: Search by language name
- **WHEN** the catalogue has a movie in Tamil (`ta`) and the user types "Tamil" in the language picker
- **THEN** "Tamil" is offered and selecting it filters to that movie

### Requirement: Posters load at a size suited to their display
Wherever a TMDB poster is shown, the app SHALL request the smallest TMDB image size that is at least as wide as the displayed width, and SHALL offer a twice-as-wide size for high-density screens. Poster URLs that are not TMDB image URLs with a size segment SHALL be shown unchanged, and the stored catalogue values SHALL NOT change.

#### Scenario: Dashboard thumbnail
- **WHEN** a 48-px-wide poster thumbnail is shown
- **THEN** the image requested is a small TMDB size (not `w500`), with a larger size offered for 2× screens

#### Scenario: Non-TMDB poster
- **WHEN** a movie's `Poster URL` points somewhere other than TMDB's image host
- **THEN** that URL is used as stored

### Requirement: The catalogue is re-checked when the tab returns
When the application's tab becomes visible again and the catalogue was last loaded more than about a minute earlier, the application SHALL re-check the catalogue in the background. The re-check SHALL NOT show a loading indicator or an error: if it fails, the last loaded data stays on screen with no message. If the server reports that the catalogue has not changed, the data on screen SHALL stay exactly as it was, with no re-sorting, re-paging or redraw. If it has changed, the new data SHALL appear under the same rules as any catalogue refresh (on-screen state preserved).

#### Scenario: File edited while the tab was hidden
- **WHEN** the user leaves the tab for several minutes, a movie is added to the catalogue file by another program, and the user returns to the tab
- **THEN** the new movie appears without a page reload, and the table keeps its sort and page

#### Scenario: Nothing changed
- **WHEN** the user returns to the tab after several minutes and the catalogue has not changed
- **THEN** no loading indicator appears and the page is not re-rendered with new data

#### Scenario: Quick tab switch
- **WHEN** the user switches away and back within a few seconds of the last load
- **THEN** no catalogue request is made

#### Scenario: Server unreachable on return
- **WHEN** the user returns to the tab after several minutes and the server is not running
- **THEN** the last loaded data stays on screen and no error hint or banner appears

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

### Requirement: Search matches every word
The Movies search SHALL split its text into words at whitespace and list a movie only when every word is found in at least one of the movie's searchable fields; different words MAY be found in different fields. Each word SHALL match as part of a longer word, ignoring case and accents. Text between a pair of double quotes SHALL count as one word, spaces included, and SHALL be found within a single field. A double quote without a partner SHALL be ignored. Search text with no words (blank, only spaces or only quotes) SHALL count as no search.

#### Scenario: Director and year
- **WHEN** the catalogue has "Inception" (director Christopher Nolan, released 2010) and the user searches "nolan 2010"
- **THEN** Inception is listed, and Nolan films from other years are not

#### Scenario: Words in any order
- **WHEN** the user searches "2010 nolan"
- **THEN** the same movies are listed as for "nolan 2010"

#### Scenario: Partial words
- **WHEN** the user searches "nol incep"
- **THEN** Inception is listed

#### Scenario: Quoted phrase
- **WHEN** the catalogue has "Star Wars" and a film whose title contains "Star" with "Wars" only in another field, and the user searches `"star wars"`
- **THEN** only the films with "star wars" inside one field are listed

#### Scenario: Unpaired quote
- **WHEN** the user searches `"nolan 2010`
- **THEN** the same movies are listed as for "nolan 2010"

### Requirement: The result count is shown and announced
The Movies page SHALL show how many movies the current search and filters list, as "<shown> of <total> movies" while a search or filter is active and "<total> movies" otherwise, with thousands separated. The count SHALL follow the search as it applies (after typing pauses), not each keystroke. The count SHALL be in a region that stays on the page and that assistive technology announces politely when its text changes. The Filters drawer's confirming button SHALL name the current count ("Show 42 movies", "Show 1 movie").

#### Scenario: Genre filter applied
- **WHEN** the catalogue has 1,989 movies, 412 of them dramas, and the user filters by genre Drama
- **THEN** the page shows "412 of 1,989 movies"

#### Scenario: No filters
- **WHEN** no search or filter is active and the catalogue has 1,989 movies
- **THEN** the page shows "1,989 movies"

#### Scenario: Count while the drawer is open
- **WHEN** the user picks a year range in the Filters drawer that leaves 42 movies
- **THEN** the drawer's button reads "Show 42 movies" before the drawer is closed

#### Scenario: Announced to screen readers
- **WHEN** a screen-reader user types a search and pauses
- **THEN** the new count is announced without moving focus from the search box

### Requirement: Revenue range is spread by order of magnitude
When the catalogue's highest box office revenue is at least ten times the larger of $1M and its lowest revenue, the revenue range control SHALL space its track by order of magnitude, so that equal distances along the track multiply the amount by the same factor. Amounts at or below $1M SHALL sit at the left end. The left and right ends SHALL stand for exactly the catalogue's lowest and highest revenue. A bound the user moves SHALL be rounded to two significant figures (more only where two would give neighbouring track positions the same amount) and kept within the catalogue's span; a bound the user doesn't move SHALL keep its exact value. Chips and the address SHALL show the dollar amounts. Otherwise the control SHALL stay evenly spaced in dollars. Each handle SHALL expose its current amount in dollars to assistive technology.

#### Scenario: Aim at a mid-budget band
- **WHEN** the catalogue's revenue runs from $10 to $2.9B
- **THEN** the $10M–$100M band takes up about 29 % of the revenue track (one of about 3.5 orders of magnitude above $1M), not about 3 %

#### Scenario: Ends are the data's span
- **WHEN** the user moves the lower handle all the way left
- **THEN** the revenue filter is removed, as no bound narrows the data

#### Scenario: Screen reader hears dollars
- **WHEN** a screen-reader user focuses the lower revenue handle
- **THEN** its value is announced as a dollar amount such as "$1.0M"

### Requirement: The Movies view and page size are remembered
The Movies page SHALL remember, in this browser, the view (table or grid) and each view's page size the user last chose, and use them on later visits, including after the browser is restarted. A choice SHALL be saved only when the user makes it; until the user has chosen a view, phone-width screens SHALL open the grid and wider screens the table. A saved value that is no longer offered SHALL be ignored. When browser storage is blocked, the page SHALL work as if nothing were saved.

#### Scenario: Grid chosen on desktop
- **WHEN** the user switches the Movies page to Grid, goes to the Dashboard, and comes back the next day
- **THEN** the Movies page opens in Grid

#### Scenario: Page size kept
- **WHEN** the user sets the table to 50 rows per page and reloads the page
- **THEN** the table shows 50 rows per page

#### Scenario: No choice yet on a phone
- **WHEN** a user who never changed the view opens the Movies page on a phone-width screen
- **THEN** the grid is shown

#### Scenario: Storage blocked
- **WHEN** browser storage is blocked and the user switches to Grid
- **THEN** the grid is shown and no error appears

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
