## ADDED Requirements

### Requirement: Touch drill-downs take two taps
On a chart that drills down or opens a film when an element is activated, a touch tap on an element SHALL first only show that element's tooltip. A second tap on the same element SHALL perform the action. A tap on another element SHALL show that element's tooltip instead, and a tap outside the elements SHALL cancel. Mouse and pen clicks SHALL perform the action on the first click.

#### Scenario: First tap shows the value
- **WHEN** a phone user taps the "Drama" segment of the Dashboard's genre chart once
- **THEN** the tooltip for Drama shows and the page does not change

#### Scenario: Second tap drills down
- **WHEN** the user then taps the "Drama" segment again
- **THEN** the Movies page opens filtered by Drama

#### Scenario: Tapping another element
- **WHEN** after one tap on Drama the user taps "Comedy" once
- **THEN** Comedy's tooltip shows and the page does not change

#### Scenario: Mouse click
- **WHEN** a desktop user clicks the "Drama" segment once
- **THEN** the Movies page opens filtered by Drama

### Requirement: Drill-down charts say how to drill down
A chart card on the Dashboard or Stats page whose chart elements can be activated SHALL show a short hint below its title naming the action and the element kind, worded for the input in use: "Click a bar to see those movies" for a mouse, "Tap a bar twice to see those movies" for touch. A chart whose elements open a film SHALL say "to open the film". A chart with no activatable elements SHALL show no hint.

#### Scenario: Desktop hint
- **WHEN** a desktop user views the Dashboard's "Rating Distribution"
- **THEN** the card reads "Click a bar to see those movies"

#### Scenario: Touch hint
- **WHEN** a phone user views the Dashboard's genre chart
- **THEN** the card reads "Tap a segment twice to see those movies"

#### Scenario: No hint without drill-down
- **WHEN** a Stats chart card holds a chart with no click action
- **THEN** that card shows no hint
