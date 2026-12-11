## ADDED Requirements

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
