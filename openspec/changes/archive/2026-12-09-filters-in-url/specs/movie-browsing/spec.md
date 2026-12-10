## ADDED Requirements

### Requirement: A filtered view has its own address
The Movies page's address SHALL always reflect its current filters: each active filter (search text once it applies, languages, genres, directors, and the year, rating, runtime and revenue ranges) appears as a query parameter, and an unfiltered page has no filter parameters. Changing filters SHALL update the address without adding a browser history entry. Opening an address with filter parameters SHALL show exactly those filters, in a new tab as well, and they then become the session's saved filters. Opening the Movies page without filter parameters SHALL restore the filters saved in the current session, if any, and the address SHALL then show them. A filter parameter with an invalid value SHALL be ignored, leaving that filter at its default, while the other parameters still apply.

#### Scenario: Bookmark a filtered view
- **WHEN** the user filters by genre Drama and years 2010–2015, bookmarks the page, and later opens the bookmark in a new tab
- **THEN** the Movies page shows Drama films from 2010–2015 with those chips

#### Scenario: Editing filters adds no history
- **WHEN** the user arrives on the Movies page from the Dashboard, applies three filters one after another, and presses Back once
- **THEN** the browser returns to the Dashboard

#### Scenario: New tab without parameters
- **WHEN** the user opens `/movies` in a new tab
- **THEN** no filters are applied and the address has no filter parameters

#### Scenario: Invalid parameter
- **WHEN** the user opens `/movies?genre=Drama&year=banana`
- **THEN** the genre filter is Drama, the year filter is unset, and the page loads normally

#### Scenario: Storage blocked
- **WHEN** site storage is blocked and the user reloads a filtered Movies page
- **THEN** the filters are still applied, taken from the address

## MODIFIED Requirements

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
