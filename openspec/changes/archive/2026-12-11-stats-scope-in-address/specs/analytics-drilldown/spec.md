## ADDED Requirements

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

## MODIFIED Requirements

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
