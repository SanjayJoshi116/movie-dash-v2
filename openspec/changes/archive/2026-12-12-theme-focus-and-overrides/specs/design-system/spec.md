## ADDED Requirements

### Requirement: Component colours come from the theme
Colours of library components (tabs, tables) SHALL be set through the theme configuration, not forced by stylesheet overrides. The only forced override SHALL be the glass fallback for browsers without backdrop blur. A hovered tab SHALL take the accent colour in both themes.

#### Scenario: Hovered tab on the dark theme
- **WHEN** the user hovers an inactive tab in the dark theme
- **THEN** its label turns the accent colour, as in the light theme

#### Scenario: A forced override is added
- **WHEN** a new forced (`!important`) declaration is added to the stylesheet outside the glass fallback
- **THEN** the theme colour check fails and names it
