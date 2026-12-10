## ADDED Requirements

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
