## MODIFIED Requirements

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
