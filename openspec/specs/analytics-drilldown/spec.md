# analytics-drilldown Specification

## Purpose

Defines how Dashboard and Stats charts summarize the movie catalogue. It also guarantees that clicking a chart element opens the Movies page filtered to exactly the set of movies that element counted.

## Requirements

### Requirement: Drill-down result matches the clicked element's count
When a user clicks a clickable chart element, the system SHALL navigate to the Movies page with filters that select exactly the movies counted in that element. The number of movies listed MUST equal the value the element showed.

#### Scenario: Rating bucket boundary
- **WHEN** a movie has a vote average of exactly 4.0 and the user clicks the "2–4" rating bar
- **THEN** that movie is not listed, and the number of listed movies equals the bar's count

#### Scenario: Runtime bucket boundary
- **WHEN** a movie runs exactly 90 minutes and the user clicks the "60–90 min" runtime bar
- **THEN** that movie is not listed, and it is listed when the user clicks the "90–120 min" bar

#### Scenario: Open-ended bucket
- **WHEN** the user clicks the "> 180 min" runtime bar
- **THEN** every movie longer than 180 minutes is listed, and the runtime filter control shows a range it can display

### Requirement: Stats drill-downs respect the Release Year Range
When the Stats page is scoped (by its Release Year Range or any other filter), every drill-down from any Stats tab SHALL also limit results to that scope. A drill-down that itself selects years (a specific year or a decade) SHALL list only the years that fall inside the active range. A drill-down that selects a value of a list filter the scope already uses SHALL list the scope's movies that have that value: with a scope in "all" mode or with one value, the value is added in "all" mode; with a scope in "any" mode, a value among the scope's values replaces them.

#### Scenario: Genre click within a narrowed range
- **WHEN** the range is 2010–2015 and the user clicks the "Drama" bar showing 40 movies
- **THEN** the Movies page lists 40 Drama movies, all released between 2010 and 2015, and the active filter chips show both the genre and the year range

#### Scenario: Decade click partially outside the range
- **WHEN** the range is 2005–2015 and the user clicks the "2000s" element
- **THEN** the Movies page lists only movies from 2005–2009

#### Scenario: Language click within a genre scope
- **WHEN** Stats is scoped to Drama and the user clicks the "French" bar showing 12 movies
- **THEN** the Movies page lists the 12 French Drama movies

#### Scenario: Genre click within a one-genre scope
- **WHEN** Stats is scoped to Drama and the user clicks the "Comedy" bar showing 9 movies
- **THEN** the Movies page lists the 9 movies that are both Drama and Comedy

### Requirement: Unknown and aggregate categories are not drill-down targets
Chart elements that stand for missing values ("Unknown") or for a group of many categories ("Other") SHALL NOT navigate when clicked, and SHALL NOT show a clickable cursor.

#### Scenario: Unknown bar clicked
- **WHEN** the user clicks a bar labelled "Unknown"
- **THEN** the page does not navigate

### Requirement: Unknown numeric values are excluded by range filters
When a revenue range filter is active, the system SHALL exclude movies whose box office revenue is missing or zero. When a vote range filter is active, it SHALL exclude movies whose vote average is missing or zero. When a runtime range filter is active, it SHALL exclude movies whose runtime is missing or zero. With no range filter active, these movies SHALL still be listed. Range filter bounds and the charts that drill down into them SHALL ignore these unknown values too.

#### Scenario: Revenue range starting at zero
- **WHEN** the revenue filter is set to $0–$10M
- **THEN** movies with no recorded revenue are not listed

#### Scenario: No revenue filter
- **WHEN** no revenue filter is active
- **THEN** movies with no recorded revenue are listed

#### Scenario: Unknown runtime
- **WHEN** one movie's runtime is 0 and the shortest known runtime is 85 minutes
- **THEN** the runtime slider starts at 85, and a runtime filter of 85–90 does not list the movie with runtime 0

#### Scenario: Runtime bucket ignores unknown runtimes
- **WHEN** a movie's runtime is 0 and the user clicks the "< 60 min" runtime bar
- **THEN** that movie is neither counted in the bar nor listed

### Requirement: Stats tab URL is valid and shareable
The Stats page SHALL show the Overview tab when the requested tab is not one of the defined tabs. Whenever a tab is shown, including on arrival from a drill-down link, the page URL SHALL identify that tab.

#### Scenario: Unknown tab parameter
- **WHEN** the user opens `/stats?tab=bogus`
- **THEN** the Overview tab is selected and shown

#### Scenario: Arrival from Dashboard link
- **WHEN** the user follows a Dashboard link that opens the Box Office tab
- **THEN** the URL contains `tab=boxoffice` without the user switching tabs, and reloading shows the Box Office tab

### Requirement: Money values are labelled accurately
Charts SHALL display a zero amount as `$0` and a negative amount with a leading minus sign. "N/A" SHALL be reserved for values that are missing. A shortened amount SHALL never show 1000 or more of a unit; it SHALL move up to the next unit instead.

#### Scenario: Axis origin
- **WHEN** a box-office chart is rendered
- **THEN** the axis tick at zero reads `$0`

#### Scenario: Break-even profit
- **WHEN** a movie's profit is exactly zero
- **THEN** its tooltip reads `$0`

#### Scenario: Just under a million
- **WHEN** an amount of 999,600 is shown in shortened form
- **THEN** it reads `$1.0M`, not `$1000K`

#### Scenario: Just under a billion
- **WHEN** an amount of 999,960,000 is shown in shortened form
- **THEN** it reads `$1.0B`, not `$1000.0M`

### Requirement: Category charts use distinct colours
Category breakdown charts SHALL show at most seven named categories, with the remainder grouped as "Other". No two segments in one chart SHALL share a colour.

#### Scenario: Many production countries
- **WHEN** the catalogue spans 30 production countries
- **THEN** the country chart shows the 7 largest plus "Other", each in a distinct colour

### Requirement: Release trend covers a continuous span
The Dashboard's recent release trend SHALL cover a continuous span of the 10 most recent calendar years ending at the latest release year. Years with no releases SHALL appear with a count of zero.

#### Scenario: Gap year
- **WHEN** the catalogue has no movies released in 2019
- **THEN** the trend still shows 2019 with a value of 0, and the chart title's year range matches the axis

### Requirement: Line-chart points are easy to target
On line charts, hovering anywhere over a point's position on the x-axis SHALL show that point's tooltip. Where the point is a drill-down target, clicking there SHALL drill down, and the pointer cursor SHALL show exactly where a click would drill down.

#### Scenario: Near-miss click on the release trend
- **WHEN** the user clicks the Dashboard release trend 20 px above a year's point
- **THEN** the app opens the Movies page filtered to that year

### Requirement: Chart values are shown at their real precision
Chart tooltips SHALL show whole-number values without decimals, and other values with at most two decimals. A point with no value SHALL NOT break the tooltip. Scatter tooltips SHALL name the axes they show, using the chart's axis labels.

#### Scenario: Count tooltip
- **WHEN** the user hovers an actor with 23 appearances in "Top 15 Actors & Actresses"
- **THEN** the tooltip shows 23, not 23.00

#### Scenario: Scatter tooltip
- **WHEN** the user hovers a point in "Vote Count vs Vote Average"
- **THEN** the tooltip shows the movie name with the vote count and vote average, each named by its axis label

### Requirement: Single-series charts have no hiding legend
Bar and line charts with a single dataset SHALL NOT show a legend, so the user can't hide the only dataset by clicking it. Charts with more than one dataset SHALL keep their legend.

#### Scenario: Rating distribution
- **WHEN** the Dashboard rating distribution chart is shown
- **THEN** it has no legend, and its bars can't be hidden

### Requirement: Stats per-year chart is ordered and continuous
The Stats Overview "Movies Released per Year" chart SHALL show years in ascending order. It SHALL cover every year from the earliest to the latest dated release in scope, and years with no releases SHALL appear with a count of zero. Movies without a release year SHALL NOT appear as a point on the chart. A year with a count of zero SHALL NOT be a drill-down target.

#### Scenario: Undated movies
- **WHEN** some movies in scope have no release year
- **THEN** the chart has no "Unknown" point, and its years are in ascending order

#### Scenario: Gap years
- **WHEN** the movies in scope were released only in 1950, 1960 and 2000
- **THEN** the chart shows every year from 1950 to 2000, with 0 for the years in between, and clicking a zero year does nothing

### Requirement: Stats summary does not show unknown years as zero
When no movie in scope has a release year, the Stats Overview's Earliest Release and Latest Release SHALL show a placeholder dash instead of 0.

#### Scenario: Year range inside a gap
- **WHEN** the catalogue has movies only in 1950 and 1960 and the Release Year Range is 1952–1958
- **THEN** Earliest Release and Latest Release do not show 0

### Requirement: Stats Release Year Range stays within the data
After the catalogue changes, and when a Stats address names a range outside the data, the Stats Release Year Range SHALL be limited to the span of release years. If the range no longer overlaps the data, or covers the full span, it SHALL reset to the full span, and the Reset button SHALL be hidden. The address SHALL be corrected to the range shown, replacing the current entry.

#### Scenario: Latest year removed
- **WHEN** the range is narrowed to 2015–2024 and a refresh changes the latest release year to 2020
- **THEN** the range label reads 2015 – 2020 and the address reads `year=2015-2020`

#### Scenario: Range now covers everything
- **WHEN** the range is narrowed and a refresh makes the data span fit inside it
- **THEN** the label shows the full span, the Reset button is hidden and the address has no `year` parameter

#### Scenario: Address range outside the data
- **WHEN** the user opens `/stats?year=1800-1850` and the earliest release is 1920
- **THEN** the page shows the full span and the address has no `year` parameter

### Requirement: Stats has empty states
When the catalogue is empty, the Stats page SHALL show an empty-state message with a button that opens the Movies page, instead of the year slider and tabs. When the catalogue has movies but none fall in the Stats scope, the page SHALL show an empty-state message with a way to clear the scope, instead of the tabs; the scope chips and the year slider SHALL stay visible.

#### Scenario: Empty catalogue
- **WHEN** the Stats page loads and the catalogue has no movies
- **THEN** it shows an empty-state message and a button that navigates to the Movies page, with no year slider or tabs

#### Scenario: Range with no releases
- **WHEN** the Release Year Range covers years with no releases
- **THEN** the tabs are replaced by an empty-state message, and clearing the scope shows the previously active tab again

#### Scenario: Filter scope with no movies
- **WHEN** a Stats address scopes to a genre no movie in the catalogue has
- **THEN** the tabs are replaced by an empty-state message, and the genre chip can still be removed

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

### Requirement: Stats rating averages leave out unrated movies
Every average-rating figure on the Stats tabs (by director, actor, genre, language, release year and runtime length) SHALL count only movies with a vote average above 0. Unrated movies SHALL NOT lower an average or count toward a minimum-films threshold. A category with no rated movies SHALL NOT be plotted as an average of 0.

#### Scenario: Director with an unrated film
- **WHEN** a director has one film rated 8.0 and one unrated film (vote average 0)
- **THEN** the director does not appear in "Highest Rated Directors (2+ films)", and no rating chart shows them with an average of 4.0

#### Scenario: Language averages
- **WHEN** some movies have no language, or a language has only unrated movies
- **THEN** "Average Vote by Language" has no "Unknown" bar and no bar with an average of 0

### Requirement: Stats average-vote-by-year line covers a continuous span
The Ratings tab's "Average Vote by Year" line SHALL show every year from the earliest to the latest year with a rated release in scope, in ascending order. Years with no rated movie SHALL appear as a gap in the line, not as a point, and SHALL NOT be drill-down targets.

#### Scenario: Gap years
- **WHEN** rated movies in scope were released only in 1962 and 1971
- **THEN** the axis shows every year from 1962 to 1971, the line is broken between them, and clicking an empty year does nothing

### Requirement: Stats scope is in the address
The Stats page's scope (its Release Year Range and any other Movies filter) SHALL be part of the page address, written in the same parameter format as the Movies page address, alongside the tab. An unscoped page SHALL write no filter parameter. Changing the scope on the page SHALL replace the current history entry rather than add one. Opening, reloading, or returning (Back/Forward) to a Stats address SHALL show that scope. Invalid filter values, unknown parameters and Movies-only parameters (sort, open movie) SHALL be ignored, and the other parameters still applied.

#### Scenario: Narrowing the year range
- **WHEN** the user narrows the Release Year Range to 1990–1999 on the Ratings tab
- **THEN** the address reads `/stats?tab=ratings&year=1990-1999` and the browser history gains no entry

#### Scenario: Back after a drill-down
- **WHEN** the range is 1990–1999, the user clicks a chart element that opens the Movies page, and then presses Back
- **THEN** Stats shows the same tab with the range 1990–1999

#### Scenario: Reload and shared link
- **WHEN** the user reloads `/stats?tab=people&year=2000-2009&genre=Drama`, or opens it in a new tab
- **THEN** every tab is computed from the Drama movies released in 2000–2009

#### Scenario: Unscoped page
- **WHEN** the scope is cleared
- **THEN** the address is `/stats?tab=<tab>` with no filter parameter

#### Scenario: Invalid value
- **WHEN** the user opens `/stats?tab=overview&year=banana&genre=Drama`
- **THEN** the year parameter is ignored and the page is scoped to Drama

### Requirement: Movies opens Stats for its filtered movies
While a search or filter is active, the Movies page SHALL offer a control that opens the Stats page scoped to exactly the movies it lists (its filters and its applied search). The scope SHALL be a snapshot: later changes on the Movies page SHALL NOT change an open Stats page.

#### Scenario: Filtered Movies list
- **WHEN** the Movies page lists 42 Drama movies from 1990–1999 and the user activates "Stats for these 42 movies"
- **THEN** the Stats page opens scoped to those filters and reports 42 movies

#### Scenario: No filter active
- **WHEN** no search or filter is active on the Movies page
- **THEN** the control is not shown

### Requirement: Stats shows and edits its scope
The Stats page SHALL show every scope filter other than the Release Year Range as a removable chip, with a "Clear all" control, using the same chip wording as the Movies page; the year range SHALL stay on its slider. Removing a chip or clearing all SHALL update the charts and the address. The movie count beside the range SHALL be a link that opens the Movies page with the same scope.

#### Scenario: Removing a chip
- **WHEN** Stats is scoped to Drama and Comedy in "all" mode and the user removes the Comedy chip
- **THEN** every tab is computed from all Drama movies in the year range, and the address no longer contains Comedy

#### Scenario: Count link
- **WHEN** the range is 1990–1999, the page reports 312 movies and the user activates the count
- **THEN** the Movies page opens listing the same 312 movies

### Requirement: An inexpressible drill-down is explained
When a drill-down from a scoped Stats page selects a value of a filter that the scope already narrows to two or more values in "any" mode, and that value is not one of them, the Stats page SHALL NOT navigate; it SHALL show an alert naming the value and the scope filter and suggesting to narrow the scope first.

#### Scenario: Genre outside an any-mode scope
- **WHEN** Stats is scoped to Drama or Horror (any) and the user clicks "Comedy" in a genre chart
- **THEN** the page stays on Stats and an alert explains that Comedy within Drama or Horror can't be opened as Movies filters

#### Scenario: Genre inside an any-mode scope
- **WHEN** Stats is scoped to Drama or Horror (any) and the user clicks "Drama"
- **THEN** the Movies page lists the Drama movies of the scope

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
The Decade × Genre heatmap SHALL offer three value modes: the count of movies, the share of the decade's movies, and the share of the genre's movies; cell colour and tooltip SHALL follow the shown mode. Cell colours SHALL come from the theme's sequential ramp, a higher value always drawn with more contrast against the page background. A cell with no movies SHALL be drawn without fill, distinguishable from a cell with few movies. A key next to the chart SHALL show the ramp from the lowest to the highest non-zero value shown, labelled in the current mode's unit, with a separate swatch for empty cells. Activating a cell with at least one movie SHALL open the Movies page filtered to that genre and decade, within the Stats scope. Cells with no movies SHALL NOT be drill-down targets.

#### Scenario: Share of decade
- **WHEN** the user switches the heatmap to share of decade
- **THEN** each cell's tooltip shows the percentage of that decade's movies that have the genre

#### Scenario: Cell drill-down
- **WHEN** the user clicks the Drama cell of the 1990s holding 14 movies
- **THEN** the Movies page lists the 14 Drama movies released 1990–1999

#### Scenario: Empty cell
- **WHEN** the pointer is over a cell with no movies
- **THEN** it shows no pointer cursor and clicking it does nothing

#### Scenario: Empty versus few
- **WHEN** one cell has 0 movies and another has 1
- **THEN** the 0 cell has no fill and the 1 cell has the ramp's lightest fill

#### Scenario: Key follows the mode
- **WHEN** the heatmap shows counts from 0 to 120 (lowest non-empty cell 1), and the user then switches to share of decade with cells from 2% to 38%
- **THEN** the key first reads from 1 movie to 120 movies, then from 2% to 38%, and its empty swatch stands for 0

### Requirement: Stats Overview describes a catalogue, not a watch log
The Stats Overview SHALL present the sum of the scope's runtimes as total runtime, in minutes, hours, days and years, and SHALL NOT describe it as time watched.

#### Scenario: Total runtime card
- **WHEN** the user opens Stats Overview
- **THEN** a "Total runtime" card shows Minutes, Hours, Days and Years, and no label contains "Watched"

### Requirement: Stats summary does not show unknown runtimes as zero
When no movie in scope has a known runtime, the Stats Overview's Average, Longest and Shortest Runtime and the total runtime values SHALL show a placeholder dash instead of 0.

#### Scenario: No known runtime
- **WHEN** every movie in scope has a runtime of 0 or none
- **THEN** the runtime values show "—" with no "mins" suffix

### Requirement: Overview metric cards open what they name
Longest and Shortest Runtime SHALL open the details drawer of the film with that runtime; when several films in scope share it, they SHALL open the Movies page listing those films. Earliest and Latest Release SHALL open the Movies page for that release year, within the Stats scope. A value shown as a placeholder SHALL NOT be operable.

#### Scenario: Single longest film
- **WHEN** one film in scope has the longest runtime and the user activates Longest Runtime
- **THEN** that film's details drawer opens on the Stats page

#### Scenario: Shared shortest runtime
- **WHEN** two films in scope share the shortest runtime of 80 minutes and the user activates Shortest Runtime
- **THEN** the Movies page lists those two films

#### Scenario: Earliest release
- **WHEN** the earliest release in scope is 1954 and the user activates Earliest Release
- **THEN** the Movies page lists the scope's movies released in 1954

### Requirement: Chart data can be downloaded
Every chart card on the Stats page SHALL offer a download of the chart's figures as a CSV file named after the chart, with the same rows and columns as its data table. Values SHALL be raw numbers (not shortened or currency-formatted), text cells SHALL be guarded against spreadsheet formulas like the Movies export, and the file SHALL start with a UTF-8 byte order mark.

#### Scenario: Downloading a chart's data
- **WHEN** the user activates "Download data as CSV" on "Movies by Language"
- **THEN** a file `movies-by-language.csv` downloads with a header row and one row per language with its count

#### Scenario: Money values
- **WHEN** the user downloads the data of a revenue chart
- **THEN** revenue cells hold whole dollar amounts, not "$1.2B"

### Requirement: Chart image export names the chart and its scope
A chart exported as an image from the Stats page SHALL show the chart's title and the Stats scope (the release year span, any other scope filter, and the number of movies) above the chart, on the theme's solid background.

#### Scenario: Scoped export
- **WHEN** Stats is narrowed to 1990–1999 with 312 movies and the user downloads "Movies by Language" as PNG
- **THEN** the image shows "Movies by Language" and "1990–1999 · 312 movies" above the chart

#### Scenario: Unscoped export
- **WHEN** Stats is not scoped
- **THEN** the image shows the title and the full year span with the catalogue's movie count

### Requirement: Stats charts state their coverage
A chart on the People, Ratings, Runtime or Box Office tab that leaves out movies whose value is unknown (no rating, no runtime, no revenue, no budget, no release year) or that don't meet its vote rule SHALL say how many movies in scope it is based on, below its title, in the form "Based on N of T movies <condition>". The statement SHALL be omitted when no movie in scope is left out. It SHALL also appear in the chart's exported image and in its data table caption. When a ranking leaves out categories for having too few films, the statement SHALL say so.

#### Scenario: Box office coverage
- **WHEN** 919 of the 1,989 movies in scope have a known revenue
- **THEN** "Average Box Office Revenue by Genre" reads "Based on 919 of 1,989 movies with known revenue" below its title

#### Scenario: Nothing left out
- **WHEN** every movie in scope has a known runtime
- **THEN** "Top 50 Longest Films" shows no coverage statement

#### Scenario: Scope changes the numbers
- **WHEN** the Stats scope is narrowed to 2010–2019
- **THEN** each coverage statement counts only movies in that scope

#### Scenario: Exported image
- **WHEN** the user downloads a chart with a coverage statement as PNG
- **THEN** the image shows the statement under the title and scope lines

### Requirement: Average charts show their sample sizes
Every chart on the People, Ratings, Runtime or Box Office tab that plots an average SHALL show, for each bar or point, how many movies the average is based on: in its tooltip, and as a column of the chart's data table and its CSV download.

#### Scenario: Tooltip
- **WHEN** the user hovers the "Drama" bar of "Average Vote by Genre" and 662 rated Drama movies are in scope
- **THEN** the tooltip shows the average and "662 films"

#### Scenario: Data table
- **WHEN** the user shows the data of "Average Vote by Year"
- **THEN** each year row lists its average vote and its number of rated films

### Requirement: Category average rankings need enough films
A chart that ranks categories by an average ("Average Vote by Genre", "Average Vote by Language", "Average Box Office Revenue by Genre") SHALL include only categories with at least 5 movies whose value is known, unless fewer than 3 categories in scope meet that minimum, in which case every category with a known value SHALL be included. The minimum SHALL NOT depend on a movie's vote count. Averages over an ordered axis (release year, runtime length, decade) SHALL have no minimum.

#### Scenario: Small genre left out
- **WHEN** Western has 3 rated movies and at least 3 genres have 5 or more
- **THEN** Western does not appear in "Average Vote by Genre", and the coverage statement says categories with fewer than 5 films are left out

#### Scenario: Small catalogue
- **WHEN** only 2 genres have 5 or more rated movies in scope
- **THEN** "Average Vote by Genre" includes every genre with a rated movie

#### Scenario: Few-vote language kept
- **WHEN** a language has 265 rated movies, of which 5 have 50 or more votes
- **THEN** its average in "Average Vote by Language" is based on all 265

#### Scenario: Sparse year
- **WHEN** a release year has 1 rated movie
- **THEN** "Average Vote by Year" still plots that year, with "1 film" in its tooltip

### Requirement: Film charts open the film
On the Stats page, a chart element that stands for one film SHALL open that film's details drawer when activated: the bars of "Top 50 Longest Films", "Top 20 Highest Grossing Films", "Top 20 Highest Budget Films", "Top 20 Most Profitable Films" and the ROI ranking, and the points of the vote count vs vote average scatter. Such elements SHALL show a pointer cursor. Two films with the same name SHALL each open their own film.

#### Scenario: Opening the longest film
- **WHEN** the user clicks the first bar of "Top 50 Longest Films"
- **THEN** the details drawer opens for the film with the longest runtime in scope

#### Scenario: Opening a scatter point
- **WHEN** the user clicks a point of the vote count vs vote average scatter
- **THEN** the details drawer opens for the film that point plots

#### Scenario: Same-named films
- **WHEN** two films named "Hamlet" appear in "Top 20 Highest Grossing Films"
- **THEN** each bar opens the drawer for its own film

### Requirement: People and company charts drill down
The bars of "Top 15 Actors & Actresses" and "Highest Rated Actors & Actresses" SHALL drill down to the Movies page filtered by that actor, and the bars of "Top 15 Production Companies" SHALL drill down by that company, within the Stats scope like every Stats drill-down. "Top 15 Directors" and "Top 15 Production Companies" SHALL rank only films with a known value and say how many films that is.

#### Scenario: Actor drill-down
- **WHEN** the user clicks an actor's bar in "Top 15 Actors & Actresses" showing 7 appearances
- **THEN** the Movies page lists the 7 films in scope with that actor

#### Scenario: Company drill-down within a scope
- **WHEN** Stats is narrowed to 2000–2009 and the user clicks a company's bar
- **THEN** the Movies page lists that company's films released in 2000–2009

#### Scenario: Films with no director
- **WHEN** 57 of 1,989 films in scope have no director
- **THEN** "Top 15 Directors" ranks only named directors and reads "Based on 1,932 of 1,989 movies with a known director"

### Requirement: The vote scatter shows which ratings stand on too few votes
The vote count vs vote average scatter SHALL use a logarithmic vote-count axis, and, while the minimum-votes rule of the top-rated rankings applies, SHALL shade the region below that minimum and label it with the minimum ("Fewer than 50 votes"). When the rule is dropped (too few films meet it), no region SHALL be shaded.

#### Scenario: Wide vote range
- **WHEN** the films in scope have vote counts from 1 to 36,854
- **THEN** the vote-count axis ticks grow by powers of ten and the points spread across the width

#### Scenario: Trust band
- **WHEN** enough films have 50 or more votes for the rule to apply
- **THEN** the area left of 50 votes is shaded and labelled "Fewer than 50 votes"

#### Scenario: Small catalogue
- **WHEN** fewer films meet the vote minimum than the rule needs
- **THEN** the scatter shows no shaded band

### Requirement: The Runtime tab shows how long the films are
The Stats tab for runtime SHALL be named "Runtime" and SHALL keep the address `?tab=runtime`. It SHALL show a "Runtime Distribution" chart counting the movies in scope with a known runtime in each runtime bucket (the same buckets as "Avg Vote by Runtime Length"). Clicking a bucket SHALL drill down to that runtime range, listing exactly the movies it counts. The tab SHALL NOT show country or genre charts.

#### Scenario: Distribution counts
- **WHEN** 846 movies in scope run 120 to 149 minutes
- **THEN** the "120–150 min" bar of "Runtime Distribution" shows 846

#### Scenario: Bucket drill-down
- **WHEN** the user clicks the "90–120 min" bar
- **THEN** the Movies page lists the movies with a runtime from 90 to 119 minutes, as many as the bar showed

#### Scenario: Old link
- **WHEN** the user opens `/stats?tab=runtime`
- **THEN** the Runtime tab is shown

### Requirement: Country counts are on the Overview tab
The Overview tab SHALL show "Movies by Country" as a bar chart with the 7 largest production countries plus "Other", each in a distinct colour, counting a co-production toward each of its countries. Clicking a named country SHALL drill down by that country; "Other" SHALL NOT be a drill-down target.

#### Scenario: Co-production
- **WHEN** a movie is produced in "United Kingdom, United States of America"
- **THEN** it counts toward both bars, and no bar is named "United Kingdom, United States of America"

#### Scenario: Country drill-down
- **WHEN** the user clicks the "France" bar showing 12
- **THEN** the Movies page lists the 12 movies in scope produced in France

### Requirement: Language averages are a ranked bar chart
"Average Vote by Language" SHALL be a bar chart sorted by average, highest first, naming each language by its full name. Clicking a language SHALL drill down by that language.

#### Scenario: Sorted bars
- **WHEN** Japanese averages 7.8 and English 6.8
- **THEN** the Japanese bar comes before the English bar

#### Scenario: Language drill-down
- **WHEN** the user clicks the "Japanese" bar
- **THEN** the Movies page lists the movies in scope whose language is Japanese

### Requirement: Box Office shows losses and budget against revenue
The Box Office tab SHALL show "Biggest Flops": the 20 movies with the largest loss (revenue minus budget below zero) among movies with a known revenue and a budget of at least $100K, largest loss first, in the loss colour. It SHALL show "Budget vs Revenue": a scatter of every movie in scope with both values known, on logarithmic axes, with a break-even line (revenue equals budget) and a line at revenue 2.5 times budget, each labelled. Bars and points of both charts SHALL open the film's details drawer.

#### Scenario: No losses in scope
- **WHEN** no movie in scope earned less than its budget
- **THEN** "Biggest Flops" shows no bars and says no movie in scope lost money

#### Scenario: Small-budget loss left out
- **WHEN** a movie had a $50K budget and $10K revenue
- **THEN** it does not appear in "Biggest Flops"

#### Scenario: Reading the scatter
- **WHEN** a movie had a $100M budget and $80M revenue
- **THEN** its point lies below the break-even line

#### Scenario: Opening a flop
- **WHEN** the user clicks the first bar of "Biggest Flops"
- **THEN** the details drawer opens for the movie with the largest loss

### Requirement: Revenue by genre is a median
The Box Office tab SHALL rank genres by their median revenue in "Median Box Office Revenue by Genre", over movies with a known revenue. The tooltip and the data table SHALL also give each genre's mean revenue and number of films. Clicking a genre SHALL drill down by that genre.

#### Scenario: Blockbuster skew
- **WHEN** a genre has revenues of $10M, $20M, $30M and $2B
- **THEN** its bar shows a median of $25M, and its tooltip also shows a mean of $515M and 4 films

### Requirement: People shows frequent director–actor pairs
The People tab SHALL show "Frequent Director × Actor Pairs": the 15 director–actor pairs with the most films in scope that list both, each with at least 2 shared films, most first; a director credited as an actor in their own film SHALL NOT form a pair. Clicking a pair SHALL drill down to the movies with that director and that actor.

#### Scenario: Recurring pair
- **WHEN** a director made 8 films in scope with the same lead actor
- **THEN** the pair appears with 8 films

#### Scenario: Director acting in own film
- **WHEN** a director is also listed as an actor in 11 of their films
- **THEN** no pair names that person twice

#### Scenario: Pair drill-down
- **WHEN** the user clicks a pair showing 8 films
- **THEN** the Movies page lists those 8 films, filtered by both the director and the actor

### Requirement: Touch drill-downs take two taps
On a chart that drills down or opens a film when an element is activated, a touch tap on an element SHALL first only show that element's tooltip. A second tap on the same element SHALL perform the action. A tap on another element SHALL show that element's tooltip instead, and a tap outside the elements SHALL cancel. Mouse and pen clicks SHALL perform the action on the first click.

#### Scenario: First tap shows the value
- **WHEN** a phone user taps the "Drama" segment of the Dashboard's genre chart once
- **THEN** the tooltip for Drama shows and the page does not change

#### Scenario: Second tap drills down
- **WHEN** the user then taps the "Drama" segment again
- **THEN** the Movies page opens filtered by Drama

#### Scenario: Tapping another element
- **WHEN** after one tap on Drama the user taps "Comedy" once
- **THEN** Comedy's tooltip shows and the page does not change

#### Scenario: Mouse click
- **WHEN** a desktop user clicks the "Drama" segment once
- **THEN** the Movies page opens filtered by Drama

### Requirement: Drill-down charts say how to drill down
A chart card on the Dashboard or Stats page whose chart elements can be activated SHALL show a short hint below its title naming the action and the element kind, worded for the input in use: "Click a bar to see those movies" for a mouse, "Tap a bar twice to see those movies" for touch. A chart whose elements open a film SHALL say "to open the film". A chart with no activatable elements SHALL show no hint.

#### Scenario: Desktop hint
- **WHEN** a desktop user views the Dashboard's "Rating Distribution"
- **THEN** the card reads "Click a bar to see those movies"

#### Scenario: Touch hint
- **WHEN** a phone user views the Dashboard's genre chart
- **THEN** the card reads "Tap a segment twice to see those movies"

#### Scenario: No hint without drill-down
- **WHEN** a Stats chart card holds a chart with no click action
- **THEN** that card shows no hint

### Requirement: Doughnut charts show each segment's share
A doughnut chart's tooltip SHALL give the segment's value and its share of the chart's total, including "Other", rounded to a whole percent, and its data table SHALL include the share.

#### Scenario: Genre share
- **WHEN** the Dashboard genre chart totals 1,960 and the user hovers "Drama" with 412
- **THEN** the tooltip reads "Drama: 412 (21%)"

#### Scenario: Share in the table
- **WHEN** the user shows the data of the Dashboard's "Genre Breakdown (Top 7)"
- **THEN** each row lists the genre's count and its share

### Requirement: Ranked bar charts label every bar
A horizontal bar chart SHALL label every bar on its category axis. It SHALL be tall enough to do so unless a height is given. A label longer than 28 characters SHALL be shortened with "…", and the full label SHALL remain in the tooltip and the data table.

#### Scenario: Fifty films
- **WHEN** "Top 50 Longest Films" shows 50 bars
- **THEN** all 50 film names appear on its axis

#### Scenario: Long name
- **WHEN** a film's name has 40 characters
- **THEN** its axis label shows the first part followed by "…", and its tooltip shows the full name

### Requirement: Any category name is counted like any other
Charts and figures that count or average movies per category name (genre, language, production
company, production country, director, actor) SHALL treat every name from the catalogue as an
ordinary category, including names that coincide with built-in property names of the platform
(such as `constructor`, `toString` or `__proto__`). Such a name SHALL get a numeric count or
average like any other name, and SHALL NOT be dropped or change another category's figures.

#### Scenario: A genre named like a built-in property
- **WHEN** two movies have the genre `constructor` and one has the genre `Drama`
- **THEN** the genre counts are `constructor: 2` and `Drama: 1`, both numbers

#### Scenario: A name that would re-parent an object
- **WHEN** a movie's production company list contains `__proto__`
- **THEN** `__proto__` appears as a category with a count of 1, and no other category is added or lost

#### Scenario: Averages for such a name
- **WHEN** a director named `toString` has two rated films with votes 6 and 8
- **THEN** that director's average is 7 over 2 films

### Requirement: Bucketed charts state each bucket's real bounds
Every chart that counts or averages movies in value buckets (rating and runtime buckets, on the Dashboard and the Stats tabs) SHALL keep its short bar labels and SHALL state, for each bucket, which values it includes. The statement SHALL appear in the bar's tooltip and as a column of the chart's data table (and its CSV). It SHALL say that the upper bound is excluded, except for the last bucket, which SHALL be described as reaching the top of the scale (10.0 for ratings) or as open-ended (runtime). These bounds SHALL be the ones the bucket counts and its drill-down uses.

#### Scenario: Rating bucket tooltip
- **WHEN** the user hovers the "4–6" bar of a rating chart
- **THEN** the tooltip says the bar covers 4.0 to under 6.0

#### Scenario: Last buckets
- **WHEN** the user opens the data table of the vote distribution and of the runtime distribution
- **THEN** the last vote bucket ("9–10") reads 9.0 to 10.0, and the last runtime bucket reads as 180 minutes and over

#### Scenario: Bounds agree with the drill-down
- **WHEN** the user clicks a bucket whose table row says "90 to under 120 min"
- **THEN** the Movies runtime filter covers 90 to 119 minutes, and the listed movies equal the bar's count
