# design-system Specification

## Purpose

Defines the shared visual contract — surface/card treatment, chart color palette, and spacing/typography consistency — that every page and the app shell must follow so the app reads as one coherent, professional product rather than a set of independently styled screens.
## Requirements
### Requirement: Consistent card surface treatment
Any card-style container (stat card, chart card, highlight card, CTA card, or navigation panel) SHALL use a shared surface treatment — consistent border, corner radius, and elevation/shadow — rather than each component defining its own one-off variant. The treatment SHALL provide sufficient contrast between a card's content and its background in both the light and dark theme.

#### Scenario: Card rendered in dark theme
- **WHEN** the app theme is dark and a card-style container is rendered
- **THEN** the card uses the dark-theme surface tokens (background, border, shadow) shared by every other card-style container in the app

#### Scenario: Card rendered in light theme
- **WHEN** the app theme is light and a card-style container is rendered
- **THEN** the card uses the light-theme surface tokens shared by every other card-style container in the app

#### Scenario: Theme toggle updates all cards consistently
- **WHEN** the user switches the theme from light to dark (or vice versa)
- **THEN** every card-style container across the current page updates to the corresponding theme's surface tokens without any card retaining the previous theme's styling

### Requirement: Bounded, distinguishable chart color palette
The system SHALL provide a single shared chart color palette of eight colours, reused by every
chart on every page, in a fixed order. The palette SHALL be distinguishable by measurement, not by
eye, in both themes: every pair of neighbouring slots (including the last and the first, which a
doughnut draws side by side) SHALL differ by at least ΔE 15 (OKLab ×100) with normal colour vision
and at least ΔE 8 under simulated protanopia, deuteranopia and tritanopia; every colour SHALL have
a chroma of at least 0.1 (it doesn't read as grey) and at least 3:1 contrast against the dark
chart background. Against the light chart background a colour MAY fall below 3:1 only because
every chart also offers its figures as a table. An automated check SHALL fail when the palette
breaks any of these limits.

#### Scenario: Multi-series chart uses shared palette
- **WHEN** a chart renders more than one data series or category (e.g. a doughnut or bar chart with multiple slices/bars)
- **THEN** each series/category is assigned a color from the shared palette in slot order, and no two adjacent series share the same color

#### Scenario: Palette applied consistently across chart types
- **WHEN** two different chart components (e.g. a line chart and a bar chart) render on the same page
- **THEN** both draw their colors from the same shared palette rather than each defining independent colors

#### Scenario: Single-series chart uses one palette color
- **WHEN** a chart renders a single data series whose bars/points do not encode separate categories (e.g. a ranked top-N bar, or the Overview's movies-by-language and movies-by-country bars)
- **THEN** every element of that series uses one color from the shared palette, rather than cycling the palette so unrelated elements share a color

#### Scenario: Signed values use the semantic pair
- **WHEN** a chart encodes positive vs. negative values by color (e.g. profit vs. loss)
- **THEN** it uses the shared palette's designated positive and negative colors, which differ by at least ΔE 8 under each simulated colour-vision deficiency

#### Scenario: A palette edit that colour-blind readers can't separate
- **WHEN** a palette colour is changed so that two neighbouring slots are less than ΔE 8 apart under simulated deuteranopia
- **THEN** the unit test run fails, naming the two colours and the measured difference

Stat-card accent colors (the colored value/top border of a stat card) are not chart colors and are outside this requirement.

### Requirement: "Other" and "Unknown" are drawn in a neutral colour
In a chart that colours categories by slot, the aggregate "Other" segment and an "Unknown" segment
SHALL be drawn in a neutral grey for the current theme instead of a palette slot. The grey SHALL
differ from every palette colour by at least ΔE 15 with normal colour vision and ΔE 8 under each
simulated colour-vision deficiency, and SHALL be visible against its theme's chart background
(at least 1.5:1). Named categories keep their slots in rank order.

#### Scenario: Genre doughnut with many genres
- **WHEN** the Dashboard genre doughnut shows seven named genres plus "Other"
- **THEN** the seven genres take the first seven palette slots in order and "Other" is the theme's neutral grey

#### Scenario: Theme switch
- **WHEN** the theme changes from dark to light
- **THEN** the "Other" segment changes to the light theme's neutral grey and the named slices keep their colours

### Requirement: Shared spacing and typography scale
Page sections, cards, and navigation chrome SHALL use a shared spacing scale (for padding, gaps, and margins) and a shared typography scale (for headings, body, and secondary/muted text), rather than ad hoc pixel values chosen per component.

#### Scenario: Section spacing is consistent
- **WHEN** two different dashboard-style sections (e.g. a stat card row and a chart card row) are rendered on the same page
- **THEN** the spacing between and within those sections is drawn from the shared spacing scale

### Requirement: App shell shares dashboard tokens
Navigation chrome (sidebar, top bar, bottom navigation on mobile) SHALL use the same surface, spacing, and typography tokens as the Dashboard page, so the shell and the page content read as one visual system.

#### Scenario: Sidebar and dashboard card share surface treatment
- **WHEN** the sidebar and a Dashboard stat card are visible at the same time
- **THEN** both use the same surface tokens (background, border color, elevation/shadow) defined by this design system, differing only where content requires it (e.g. active-item highlight)
- **AND** the sidebar, top bar, and bottom navigation, being full-bleed edge panels, draw only the edge border that faces the page content and have no corner radius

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

### Requirement: The pre-paint theme rule matches the application's
The theme chosen before the application loads (to paint the page in the right colours) and the theme the application then applies SHALL come from the same rule: a saved light or dark choice wins, else the operating system's preference, else dark. An automated check SHALL run the pre-paint script for every combination of saved value (light, dark, none, unrecognised, storage blocked) and operating-system preference (dark, light, unavailable), and SHALL fail when the script picks a different theme than the application's rule.

#### Scenario: Script drifts from the app
- **WHEN** the pre-paint script is changed to default to light when nothing is saved and the OS preference is unavailable
- **THEN** the automated check fails, naming that combination

#### Scenario: Storage blocked
- **WHEN** reading storage throws and the OS prefers light
- **THEN** both the pre-paint script and the application pick light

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

### Requirement: Component colours come from the theme
Colours of library components (tabs, tables) SHALL be set through the theme configuration, not forced by stylesheet overrides. The only forced override SHALL be the glass fallback for browsers without backdrop blur. A hovered tab SHALL take the accent colour in both themes.

#### Scenario: Hovered tab on the dark theme
- **WHEN** the user hovers an inactive tab in the dark theme
- **THEN** its label turns the accent colour, as in the light theme

#### Scenario: A forced override is added
- **WHEN** a new forced (`!important`) declaration is added to the stylesheet outside the glass fallback
- **THEN** the theme colour check fails and names it
