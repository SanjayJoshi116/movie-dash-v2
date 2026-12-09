## ADDED Requirements

### Requirement: Shell theme colours have one source
The app shell's per-theme colours (page background, accent, accent text, surface colours and the text colours set for contrast) SHALL be defined once. The UI library's theme, the shell components, the stylesheet's theme variables and the colour painted before the app loads SHALL all carry those same values, and an automated check SHALL fail when any copy differs or when a shell text colour falls below 4.5:1 against the background it is drawn on.

#### Scenario: A copy drifts
- **WHEN** a theme colour is changed in the stylesheet but not in the shared definition
- **THEN** the unit test run fails and names the colour and both values

#### Scenario: Pre-paint matches the theme
- **WHEN** the page loads in either theme
- **THEN** the background painted before the app's code runs is the same colour as the theme's base background

#### Scenario: Contrast regression caught without a browser
- **WHEN** a shell text colour is changed to one below 4.5:1 against its background in either theme
- **THEN** the unit test run fails
