## ADDED Requirements

### Requirement: Charts use the app's font
Every chart's text (legends, axis labels, tooltips and the title band of an exported image) SHALL use the application's own font stack, the same one as the page text. One chart SHALL NOT mix font families.

#### Scenario: One family per chart
- **WHEN** a bar chart with a legend renders
- **THEN** its legend, axis labels and tooltip are drawn in the page's font family

#### Scenario: Not Windows-only
- **WHEN** the app runs on a system without Segoe UI
- **THEN** chart text uses the next available font in the app's stack, as the page text does

### Requirement: Sequential values use one colour ramp
Charts that encode a quantity by colour intensity SHALL take their colours from one shared sequential ramp per theme, running from a colour close to the page background (low values) to the colour with the most contrast against it (high values). Its lightness SHALL change in one direction, and its lowest step SHALL still be distinguishable from the page background. Colour SHALL NOT be produced by transparency over the background.

#### Scenario: Same value, both themes
- **WHEN** the heatmap is shown in light and in dark theme
- **THEN** its highest cell is the ramp's highest-contrast step in each theme, and its lowest non-empty cell the ramp's first step
