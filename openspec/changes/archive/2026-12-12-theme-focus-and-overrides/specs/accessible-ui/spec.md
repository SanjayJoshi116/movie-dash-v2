## ADDED Requirements

### Requirement: Keyboard focus is visible on both themes
Every focus indicator the app draws itself SHALL contrast at least 3:1 with the page background in the dark and the light theme, and SHALL take its colour from the theme rather than a fixed colour.

#### Scenario: Focused movie name on the light theme
- **WHEN** a keyboard user moves focus to a movie name in the light theme
- **THEN** its focus outline contrasts at least 3:1 with the page background

#### Scenario: A fixed focus colour is added
- **WHEN** a focus style with a fixed colour is added to the stylesheet
- **THEN** the theme colour check fails and names the rule
