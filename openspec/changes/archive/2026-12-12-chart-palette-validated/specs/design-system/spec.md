## RENAMED Requirements

- FROM: `### Requirement: Bounded, muted chart color palette`
- TO: `### Requirement: Bounded, distinguishable chart color palette`

## MODIFIED Requirements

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

## ADDED Requirements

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
