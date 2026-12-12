# accessible-ui Specification

## Purpose

Sets a baseline for accessibility, legibility and presentation consistency across the app shell and the Dashboard, Movies and Stats pages. Keyboard and screen-reader users must be able to operate everything, and content must stay readable in both themes.
## Requirements
### Requirement: Interactive controls have accessible names
Every interactive control SHALL expose an accessible name that describes its action, including icon-only buttons and icon-only links. Interactive elements MUST NOT be nested inside other interactive elements.

#### Scenario: Theme toggle
- **WHEN** a screen reader focuses the theme toggle in dark theme
- **THEN** it announces a name such as "Switch to light mode"

#### Scenario: Template download
- **WHEN** a keyboard user tabs through the top bar
- **THEN** the template download is a single focus stop with an accessible name

#### Scenario: Collapsed sidebar logo
- **WHEN** the sidebar is collapsed and a screen reader focuses the logo link
- **THEN** it announces a name that identifies the app and the Dashboard, not an icon name

### Requirement: State is not conveyed by colour alone
Any status shown by a colour indicator SHALL also be available to assistive technology as text.

#### Scenario: Filters active
- **WHEN** at least one filter is active and a screen reader focuses the Filters button
- **THEN** it announces that filters are active

### Requirement: Decorative glyphs are hidden from assistive technology
Emoji and icons used decoratively in headings, tab labels and navigation links SHALL NOT be announced.

#### Scenario: Movies heading
- **WHEN** a screen reader reads the Movies page heading
- **THEN** it announces "Movies" without an emoji description

#### Scenario: Mobile navigation links
- **WHEN** a screen reader reads the bottom navigation on a phone-width screen
- **THEN** each link is announced by its visible label only (for example "Movies"), without an icon name

### Requirement: Table semantics are preserved
Rows in the movies table SHALL keep their table-row role while still opening details when activated with the mouse, Enter or Space.

#### Scenario: Screen reader table navigation
- **WHEN** a screen reader user navigates the movies table
- **THEN** rows and cells are announced with their table positions, and pressing Enter on a focused row opens its details

### Requirement: Content is legible in both themes
All text and rank indicators SHALL have sufficient contrast against their background in both light and dark themes. Exported chart images SHALL have an opaque background matching the theme they were exported from. Controls SHALL keep their labels readable at phone width rather than being squeezed until the label is cut off. The top bar's catalogue count SHALL reach at least 4.5:1 against its badge in both themes.

#### Scenario: Light-theme rank badges
- **WHEN** the Top-N explorer is viewed in light theme
- **THEN** ranks 6 through 10 are clearly readable

#### Scenario: Light-theme Top-N row text
- **WHEN** the Top-N explorer is viewed in light theme
- **THEN** each row's director and genres line, and the minimum-votes note, use the theme's secondary text colour, not a fainter one

#### Scenario: Top-N toolbar on a phone
- **WHEN** the Top-N explorer is viewed at 320 px wide with the minimum-votes note shown
- **THEN** the metric selector keeps its full width, the toolbar wraps onto a second line, and the page does not scroll sideways

#### Scenario: Dark-theme chart export
- **WHEN** a user downloads a chart as PNG in dark theme and opens it in an image viewer
- **THEN** the chart is shown on a dark opaque background

#### Scenario: Light-theme catalogue count
- **WHEN** the app is shown in light theme with the catalogue loaded
- **THEN** the movie count in the top bar uses the theme's accent text colour and contrasts at least 4.5:1 with its badge

### Requirement: Release dates use one display format
Every user-visible release date SHALL be shown as DD-MM-YYYY.

#### Scenario: Recent releases
- **WHEN** the Dashboard shows recent releases
- **THEN** each date is formatted DD-MM-YYYY

### Requirement: Top-rated rankings require meaningful vote counts
The "highest rated" and "lowest rated" rankings on the Stats page and the Dashboard's "Top Rated" highlight SHALL include only movies with at least a minimum number of votes, and SHALL apply the same rule. The Stats People tab's "Highest Rated Directors" and "Highest Rated Actors & Actresses" SHALL average only movies that meet the same rule, and SHALL still require at least 2 such movies per person. When too few movies meet the minimum for a meaningful ranking, all of them MAY drop the minimum, and all SHALL drop it under the same condition. Unrated movies SHALL never be picked.

#### Scenario: Single-vote outlier
- **WHEN** a movie has a 10.0 average from one vote
- **THEN** it does not appear in the highest-rated ranking

#### Scenario: Single-vote low outlier
- **WHEN** a movie has a 1.0 average from one vote and enough movies have many votes for the minimum to apply
- **THEN** it does not appear in the lowest-rated ranking

#### Scenario: Dashboard agrees with Stats
- **WHEN** the catalogue has a 10.0 movie with 1 vote and enough movies with many votes for the minimum to apply
- **THEN** the Dashboard's Top Rated highlight shows the same movie as the first entry of the Stats Highest Rated ranking

#### Scenario: Director with few-vote films
- **WHEN** enough movies have many votes for the minimum to apply, and a director's films are rated 10.0 from 1 vote each
- **THEN** that director does not appear in "Highest Rated Directors"

#### Scenario: Small catalogue keeps person rankings
- **WHEN** fewer movies meet the vote minimum than the ranking needs, and a director has two rated films
- **THEN** that director can appear in "Highest Rated Directors", as with the other rankings

### Requirement: Images degrade to a placeholder
Every movie poster image, including Add Movie search results, SHALL show the standard placeholder when the image URL is missing or fails to load.

#### Scenario: Broken poster in search results
- **WHEN** an Add Movie result's poster URL fails to load
- **THEN** the placeholder image is shown in its place

### Requirement: Add Movie year input is validated
The Add Movie year field SHALL accept only a four-digit year, and SHALL tell the user when the value is invalid instead of searching without it.

#### Scenario: Three-digit year
- **WHEN** the user enters "199" as the year and searches
- **THEN** no search is sent and the field shows a validation message

### Requirement: Navigation shell renders correctly from first paint
The app shell SHALL NOT briefly show the mobile navigation on wide screens while loading. On a screen narrower than the tablet breakpoint (768px) that still shows the sidebar, the sidebar SHALL be collapsed from the first paint. The current section SHALL be highlighted whether or not the URL has a trailing slash.

#### Scenario: Desktop load
- **WHEN** the app loads on a 1440px-wide window
- **THEN** the bottom navigation never appears

#### Scenario: Tablet load
- **WHEN** the app loads on a 700px-wide window
- **THEN** the sidebar is shown collapsed, without the user resizing the window

#### Scenario: Trailing slash
- **WHEN** the user opens `/movies/`
- **THEN** Movies is highlighted as the current section

### Requirement: Error screen offers real recovery
When a page crashes, the error view SHALL fit inside the content area and SHALL clear when the user navigates, including when the user follows a navigation link to the section that is already shown. Its retry action SHALL reload the catalogue before re-rendering. In-page URL updates that replace the current history entry SHALL NOT reset the page. When a page's code fails to download, the error view SHALL say that the app may have been updated or the connection lost, and SHALL offer reloading the page as its primary action. When the app itself crashes outside any page, the error view SHALL be legible in the active theme, even if the crash happened inside the UI library or the theme provider, and SHALL offer reloading the page.

#### Scenario: Navigate away from a crash
- **WHEN** the Stats page shows the error view and the user clicks Movies in the navigation
- **THEN** the Movies page renders normally

#### Scenario: Re-open the crashed section
- **WHEN** the Stats page shows the error view at `/stats?tab=people` and the user clicks Stats in the navigation
- **THEN** the error view clears and Stats renders again from its default tab

#### Scenario: Switching Stats tabs
- **WHEN** the user switches Stats tabs and the URL's `tab` parameter updates
- **THEN** the Stats page is not remounted

#### Scenario: Page code fails to download
- **WHEN** the Movies page's code can't be downloaded
- **THEN** the error view says the app may have been updated or the connection lost, "Reload page" is the primary button, and "Try Again" is still offered

#### Scenario: App-level crash in dark theme
- **WHEN** the app crashes above the page area while the dark theme is active
- **THEN** the error view's heading and message are light text on the dark page, at least 4.5:1, and a "Reload page" button reloads the app

#### Scenario: App-level crash in light theme
- **WHEN** the app crashes above the page area while the light theme is active
- **THEN** the error view's heading and message are dark text on the light page, at least 4.5:1

### Requirement: Catalogue count is always visible
The catalogue count indicator SHALL show the number of movies, including when that number is zero, once a load has succeeded. It SHALL NOT show a count while the first catalogue load has failed and no data has been loaded.

#### Scenario: Empty catalogue
- **WHEN** the catalogue has no movies
- **THEN** the count indicator shows 0

#### Scenario: First load failed
- **WHEN** the first catalogue request fails and the page shows the load error
- **THEN** the top bar shows no movie count

### Requirement: Load failures explain the cause
When the catalogue fails to load, the error shown SHALL include the reason the server gave, if it gave one, instead of only a generic status-code message. When the catalogue server could not be reached (no response, a gateway error from a proxy, or a server error with no error text), the error SHALL say that the catalogue server can't be reached and name the commands that start it, on the first-load error and on a failed background refresh alike. On the first load, if the server could not be reached or reports that the catalogue is still loading, the app SHALL keep showing the loading placeholder and retry automatically with increasing delays, for about 7 seconds in all, before showing an error. A failure that carries the server's error text SHALL be shown at once, without retrying.

#### Scenario: Server reports a reason
- **WHEN** the first catalogue request fails with a response body whose error is "Catalogue file could not be loaded; see server log"
- **THEN** the load error shows that text

#### Scenario: Server still loading
- **WHEN** the first catalogue request returns 503 and the next request succeeds
- **THEN** the page shows the catalogue without displaying an error

#### Scenario: Server starts a moment after the page
- **WHEN** the first catalogue requests fail with a 502 and an empty body for about two seconds, and a later request succeeds
- **THEN** the page shows the catalogue without displaying an error

#### Scenario: Server not running
- **WHEN** every catalogue request fails with a 502 and an empty body
- **THEN** after the retries the load error says the catalogue server can't be reached and names `npm run dev` and `npm start`, not a status-code message

#### Scenario: Server stops after the first load
- **WHEN** the catalogue has loaded, the server then stops, and the user adds or deletes a movie
- **THEN** the top bar's refresh-failure hint says the catalogue server can't be reached, and the last loaded data stays on screen

### Requirement: Back and Forward keep the scroll position
Navigating to a new section SHALL start at the top of the page. Returning to a page with the browser's Back or Forward SHALL NOT force the page to the top.

#### Scenario: Back to Dashboard
- **WHEN** the user scrolls the Dashboard down, follows a drill-down to Movies, then presses Back
- **THEN** the Dashboard is not scrolled to the top by the app

#### Scenario: Link to a new section
- **WHEN** the user scrolls down on Movies and clicks Stats in the navigation
- **THEN** the Stats page opens at the top

### Requirement: Background activity is announced
A background catalogue refresh indicator SHALL be exposed to assistive technology as a status with descriptive text.

#### Scenario: Refresh after adding a movie
- **WHEN** a movie is added and the catalogue refreshes in the background
- **THEN** a status element containing text such as "Refreshing catalogue" is present until the refresh ends

### Requirement: Grid cards expose their details
A clickable movie card SHALL expose the details it shows (rating, year, language, director, genres, runtime) to assistive technology, not only the movie's name.

#### Scenario: Screen reader on the grid
- **WHEN** a screen reader focuses a movie card in the grid view
- **THEN** it announces the movie's name and that it opens details, followed by the card's visible details

### Requirement: Control hints are reachable without a mouse
An explanation attached to a control SHALL be available to keyboard and screen-reader users, not only on mouse hover over a separate icon.

#### Scenario: Export CSV hint
- **WHEN** a screen reader focuses the Export CSV button
- **THEN** it announces that the export contains the movies currently shown, not the full dataset

### Requirement: Clickable summaries announce what they show
A clickable card or list entry that summarises data SHALL have an accessible name that includes the information shown on it, not only the action. A stat card's name SHALL include its value; a highlight card's name SHALL include which highlight it is, the movie and its detail; a recent-release entry's name SHALL include the movie, its release date and its rating.

#### Scenario: Box office card
- **WHEN** a screen reader focuses the Total Box Office card
- **THEN** it announces the total amount as well as that the card opens details

#### Scenario: Highlight card
- **WHEN** a screen reader focuses the Top Rated highlight
- **THEN** it announces "Top Rated", the movie's name and its rating

### Requirement: Lists keep their list semantics
A list whose entries are clickable SHALL still be exposed to assistive technology as a list with its number of items. The clickable control SHALL be inside each list item, not replace the item's role.

#### Scenario: Recent Releases
- **WHEN** a screen reader user moves to the Dashboard's Recent Releases
- **THEN** it is announced as a list of its entries, and each entry contains a button that opens the movie's details with Enter or Space

### Requirement: Dashboard headings follow the page outline
Dashboard headings SHALL NOT skip levels: section titles SHALL be one level below the page title, and headings inside a section one level below the section title.

#### Scenario: Heading navigation
- **WHEN** a screen reader user lists the Dashboard's headings
- **THEN** the page title is followed by the section titles one level below it, with no level skipped

### Requirement: Failed requests always show a message
When a search, import or delete request fails, the user SHALL see an error message. If the server's error text is missing or blank, a generic message SHALL be shown instead.

#### Scenario: Blank server error on search
- **WHEN** a TMDB search request fails with a response body whose error is an empty string
- **THEN** the Add Movie dialog shows a generic error message

#### Scenario: Blank server error on delete
- **WHEN** a delete request fails with a response body whose error is an empty string
- **THEN** the details drawer shows a generic delete error message

### Requirement: Motion follows the reduced-motion preference
When the operating system or browser asks for reduced motion, the app SHALL NOT animate: drawers, modals, dropdowns and tooltips SHALL appear and disappear without transition, charts SHALL draw in their final state, and cards SHALL NOT move on hover. Summary numbers SHALL show their final values on first paint whether or not reduced motion is requested. The app SHALL follow a change to the preference while it is open, without a reload. Loading indicators that show ongoing activity MAY keep moving. Without the preference, motion SHALL be as before.

#### Scenario: Opening a drawer with reduced motion
- **WHEN** reduced motion is requested and the user opens a movie's details drawer
- **THEN** the drawer is fully shown at once, with no running transition

#### Scenario: Stats Overview numbers
- **WHEN** the user opens Stats Overview, with or without reduced motion
- **THEN** each stat card shows its final value on first paint

#### Scenario: Scope change
- **WHEN** the user narrows the Stats year range
- **THEN** the Overview numbers change straight to their new values without counting from zero

#### Scenario: Charts
- **WHEN** reduced motion is requested and a chart is drawn or its data changes
- **THEN** the chart appears in its final state without animating

#### Scenario: Preference changed while open
- **WHEN** the app is open with motion and the user turns on reduced motion in the OS
- **THEN** the next drawer, modal or hover has no motion, without reloading the page

#### Scenario: No preference
- **WHEN** no reduced-motion preference is set
- **THEN** drawers, charts and the hover lift animate as before

### Requirement: Site navigation is a list of links
The desktop sidebar's section navigation SHALL be a list of links inside the main navigation landmark, not an ARIA menu: no element in it SHALL have the `menu` or `menuitem` role. The link for the section being shown SHALL be marked as the current page and visibly highlighted. When the sidebar is collapsed, each link SHALL keep its section name as its accessible name and SHALL show that name in a tooltip on hover and on keyboard focus.

#### Scenario: Navigation roles
- **WHEN** the app is shown on a desktop-width window
- **THEN** the main navigation contains a list with Dashboard, Movies and Stats links, and no menu or menuitem roles

#### Scenario: Current section
- **WHEN** the user is on `/stats`
- **THEN** the Stats link is marked as the current page and highlighted, and the other two are not

#### Scenario: Collapsed sidebar names
- **WHEN** the sidebar is collapsed and the user tabs to the Movies link
- **THEN** the link's accessible name is "Movies" and a tooltip shows "Movies"

#### Scenario: Keyboard navigation
- **WHEN** focus is on the Dashboard link and the user presses Tab
- **THEN** focus moves to the Movies link, and Enter navigates to the Movies page

### Requirement: Main views pass automated accessibility checks
The end-to-end suite SHALL scan, in both the dark and light themes:
- the Dashboard;
- the Movies page in table view, in grid view, with a movie's details drawer open, with the filters drawer open, and with the Add Movie dialog open;
- each Stats tab.

The scans SHALL use automated WCAG 2.1 level A and AA rules. The suite SHALL fail on any violation rated serious or critical, unless it matches an entry in a reviewed allowlist. Each allowlist entry SHALL name the rule, the element it applies to and the reason, and refer to a logged bug or an accepted limitation.

#### Scenario: Clean view
- **WHEN** the accessibility scan runs on the Dashboard in the light theme
- **THEN** it reports no serious or critical violations and the test passes

#### Scenario: Contrast regression
- **WHEN** a change makes navigation text fail colour contrast on the light theme
- **THEN** the scan for that view fails, naming the rule and the element

#### Scenario: Allowlisted exception
- **WHEN** a violation matches an allowlist entry's rule and element
- **THEN** it does not fail the scan, and the allowlist entry states why it is accepted

#### Scenario: Stale allowlist entry
- **WHEN** an allowlist entry matches no violation in any scan
- **THEN** the suite reports it, so fixed exceptions are removed

### Requirement: Summary values are legible in both themes
The value shown on a Dashboard stat card and on a Stats Overview metric card SHALL contrast at least 4.5:1 with the card's surface in both the light and the dark theme. A card MAY keep a brighter accent colour for its decorative parts (top border, icon) as long as the value text itself meets that ratio. An automated check that needs no browser SHALL fail when a value colour falls below 4.5:1 in either theme, or when a card paints a value in an accent colour that has no light-theme shade defined.

#### Scenario: Light-theme Dashboard stat cards
- **WHEN** the Dashboard is shown in light theme with movies loaded
- **THEN** the Total Movies, Average Rating, Average Runtime and Total Box Office values each contrast at least 4.5:1 with their card

#### Scenario: Light-theme Stats Overview metrics
- **WHEN** the Stats Overview tab is shown in light theme
- **THEN** every metric value (for example Earliest Release, Longest Runtime, Languages) contrasts at least 4.5:1 with its card

#### Scenario: Dark theme unchanged
- **WHEN** the Dashboard is shown in dark theme
- **THEN** each stat value keeps its bright accent colour, which contrasts at least 4.5:1 with the dark card

#### Scenario: Accent keeps its decorative role
- **WHEN** a stat card is shown in light theme
- **THEN** its top border and icon still use the card's bright accent colour

#### Scenario: Regression caught without a browser
- **WHEN** a value accent's light shade is changed to a colour below 4.5:1, or a card is given a new accent without a light shade
- **THEN** the build's type check or the unit test run fails, naming the accent

### Requirement: The active-filters indicator is visible on both themes
The indicator that shows filters are active on the Movies page SHALL have a contrast ratio of at least 3:1 against the surface behind it, in both the dark and the light theme.

#### Scenario: Light theme
- **WHEN** a filter is active and the light theme is shown
- **THEN** the indicator dot beside the Filters button has at least 3:1 contrast against the toolbar

### Requirement: Movie name links keep their names and details
The movie-name control in table rows and grid cards SHALL be a link whose accessible name contains the visible movie name ("View details for <name>"), and in the grid SHALL keep referring to the card's other visible details as its description. Table rows SHALL stay plain rows (no row-level role or tab stop).

#### Scenario: Screen reader on a grid card link
- **WHEN** a screen reader focuses a movie name in the grid
- **THEN** it announces a link "View details for <name>" followed by the card's visible details

### Requirement: Add Movie outcomes are announced
Every input in the Add Movie dialog SHALL have an accessible name that doesn't depend on its placeholder, and an error shown by the dialog SHALL be referenced by its inputs' descriptions. The dialog SHALL announce, through a status region that stays mounted, the number of results after each search ("12 results", "No results") and the title of each film once its import succeeds ("Imported The Matrix").

#### Scenario: Search announced
- **WHEN** a screen reader user searches and 12 results arrive
- **THEN** "12 results" is announced without moving focus

#### Scenario: Import announced
- **WHEN** the user imports "The Matrix"
- **THEN** "Imported The Matrix" is announced and focus stays in the results list

### Requirement: The Top 10 list reads as a ranking
The Stats Top 10 list SHALL be an ordered list, so assistive technology announces each entry's position and the list length. Each entry's movie name SHALL be a keyboard-operable control named by the movie, and the entry SHALL show no separator for a missing director or genres.

#### Scenario: Screen reader
- **WHEN** a screen reader reaches the Top 10 list
- **THEN** it announces a list with its number of items, and each item's movie name as a control

#### Scenario: Missing director
- **WHEN** a ranked movie has genres but no director
- **THEN** its detail line shows only the genres, with no leading separator

### Requirement: Chart figures can be read as a table
Every chart card on the Stats page SHALL offer a keyboard-operable control that shows and hides the chart's figures as a data table whose caption is the chart's title. The table SHALL have one row per category and one column per series, values formatted as in the chart's tooltips; a scatter chart's table SHALL list one row per plotted film with both axis values; a heatmap's table SHALL list its rows and columns as the chart does. The control SHALL expose whether the table is shown. On a chart whose elements are clickable, each row whose element is clickable SHALL offer a control that performs the same action as clicking that element (a drill-down, or opening the film's details drawer); rows that are not targets (such as "Other" and "Unknown") SHALL NOT.

#### Scenario: Reading a bar chart
- **WHEN** the user activates "Show data" on "Movies by Language"
- **THEN** a table captioned "Movies by Language" lists each language bar with its movie count, and the control reports that the table is shown

#### Scenario: Keyboard drill-down
- **WHEN** the table of a genre chart is shown and the user activates the "Drama" row's control with the keyboard
- **THEN** the Movies page opens filtered exactly as a click on the Drama bar would

#### Scenario: Aggregate row
- **WHEN** a chart's table includes an "Other" row
- **THEN** that row shows its value but offers no drill-down control

#### Scenario: Scatter chart
- **WHEN** the user shows the data of the vote count vs vote average scatter
- **THEN** the table lists each plotted film with its vote count and vote average

#### Scenario: Opening a film from the keyboard
- **WHEN** the table of "Top 50 Longest Films" is shown and the user activates the first row's control with the keyboard
- **THEN** the details drawer opens for that film, as a click on the first bar would

### Requirement: Dashboard charts can be read as a table
Each chart card on the Dashboard SHALL offer a keyboard-operable control that shows and hides the chart's figures as a data table captioned by the card's title, with one row per category, point or bucket and values formatted as in the chart's tooltips. The control SHALL expose whether the table is shown. Each row whose chart element drills down SHALL offer a control that performs the same drill-down; rows that are not drill-down targets (such as "Other", a year with no releases or an empty rating bucket) SHALL NOT.

#### Scenario: Reading the rating distribution
- **WHEN** the user activates "Show data" on the Dashboard's "Rating Distribution"
- **THEN** a table captioned "Rating Distribution" lists each rating bucket with its movie count, and the control reports that the table is shown

#### Scenario: Keyboard drill-down from the Dashboard
- **WHEN** the genre table is shown and the user activates the "Drama" row's control with the keyboard
- **THEN** the Movies page opens filtered exactly as a click on the Drama segment would

#### Scenario: Year without releases
- **WHEN** the release trend's table includes a year with 0 releases
- **THEN** that row shows 0 and offers no drill-down control

### Requirement: Closing a drawer or dialog returns focus to what opened it
When a details drawer, the Filters drawer or the Add Movie dialog closes, keyboard focus SHALL
return to the control that opened it, provided that control is still on the page, so a keyboard
user continues from where they were.

#### Scenario: Movie details from the table by keyboard
- **WHEN** a keyboard user presses Enter on a movie's name link in the table and then Escape in the details drawer
- **THEN** the drawer closes and focus is on that movie's name link

#### Scenario: Movie details from the grid by keyboard
- **WHEN** a keyboard user presses Enter on a movie's name link in the grid view and then Escape in the details drawer
- **THEN** the drawer closes and focus is on that card's name link

#### Scenario: Add Movie by keyboard
- **WHEN** a keyboard user opens Add Movie, imports a search result with Enter and presses Escape
- **THEN** the status line has announced "Imported <title>", the dialog closes and focus is on the Add Movie button

### Requirement: Removing a filter chip keeps keyboard focus in place
When a filter chip's remove button or "Clear all" is activated, focus SHALL move to the next
chip's remove button, or to the previous one when it was the last chip. When no chip is left,
focus SHALL move to the page's filter control: the Filters button on the Movies page, the Release
Year Range slider on the Stats page. Focus SHALL NOT fall back to the page body.

#### Scenario: Removing a chip among several
- **WHEN** three filters are active and a keyboard user removes the middle chip
- **THEN** focus is on the remove button of the chip that followed it

#### Scenario: Removing the last chip
- **WHEN** a keyboard user removes the only active filter's chip on the Movies page
- **THEN** focus is on the Filters button

#### Scenario: Last scope chip on Stats
- **WHEN** a keyboard user removes the only scope chip on the Stats page
- **THEN** focus is on the Release Year Range slider

#### Scenario: Clear all
- **WHEN** a keyboard user activates "Clear all" on the Movies page
- **THEN** every filter is cleared and focus is on the Filters button

### Requirement: Every page has one top-level heading
Each page (Dashboard, Movies, Stats, Page not found) SHALL have exactly one level-1 heading, its page title, and the headings below it SHALL NOT skip a level: Dashboard section titles at level 2 and the card titles inside a section at level 3, Stats chart card titles at level 2. The page title's visual size SHALL stay as it is.

#### Scenario: Jump to the top-level heading
- **WHEN** a screen-reader user on any page moves to the first level-1 heading
- **THEN** it is the page title, and the page has no other level-1 heading

#### Scenario: Stats chart cards follow the page title
- **WHEN** a screen-reader user lists the headings of a Stats tab
- **THEN** the page title is at level 1 and every chart card title at level 2

#### Scenario: The scan checks for the top-level heading
- **WHEN** the automated accessibility scan runs on a main view whose page has no level-1 heading
- **THEN** the scan fails and names the missing heading

### Requirement: The browser tab title names what is open
The browser tab title SHALL start with what the address names beyond the page: the open movie's name (with its release year when known) while its details are open on the Movies page, and the active tab's name on the Stats page, followed by the page name and the app name. With nothing open it SHALL be the page name and the app name.

#### Scenario: Movie details open
- **WHEN** the user opens the details of "Heat" (1995) on the Movies page
- **THEN** the tab title is "Heat (1995) · Movies · MovieDash"

#### Scenario: Stats tab
- **WHEN** the user shows the Ratings tab of the Stats page
- **THEN** the tab title is "Ratings · Statistics Dashboard · MovieDash"

#### Scenario: Details closed
- **WHEN** the user closes the movie details on the Movies page
- **THEN** the tab title is "Movies · MovieDash" again

### Requirement: Keyboard focus is visible on both themes
Every focus indicator the app draws itself SHALL contrast at least 3:1 with the page background in the dark and the light theme, and SHALL take its colour from the theme rather than a fixed colour.

#### Scenario: Focused movie name on the light theme
- **WHEN** a keyboard user moves focus to a movie name in the light theme
- **THEN** its focus outline contrasts at least 3:1 with the page background

#### Scenario: A fixed focus colour is added
- **WHEN** a focus style with a fixed colour is added to the stylesheet
- **THEN** the theme colour check fails and names the rule
