## ADDED Requirements

### Requirement: Chart figures can be read as a table
Every chart card on the Stats page SHALL offer a keyboard-operable control that shows and hides the chart's figures as a data table whose caption is the chart's title. The table SHALL have one row per category and one column per series, values formatted as in the chart's tooltips; a scatter chart's table SHALL list one row per plotted film with both axis values; a heatmap's table SHALL list its rows and columns as the chart does. The control SHALL expose whether the table is shown. On a chart whose elements drill down, each row that is a drill-down target SHALL offer a control that performs that drill-down; rows that are not targets (such as "Other" and "Unknown") SHALL NOT.

#### Scenario: Reading a bar chart
- **WHEN** the user activates "Show data" on "Movies by Language"
- **THEN** a table captioned "Movies by Language" lists each language bar with its movie count, and the control reports that the table is shown

#### Scenario: Keyboard drill-down
- **WHEN** the table of a genre chart is shown and the user activates the "Drama" row's control with the keyboard
- **THEN** the Movies page opens filtered exactly as a click on the Drama bar would

#### Scenario: Aggregate row
- **WHEN** a chart's table includes an "Other" row
- **THEN** that row shows its value but offers no drill-down control

#### Scenario: Scatter chart
- **WHEN** the user shows the data of the vote count vs vote average scatter
- **THEN** the table lists each plotted film with its vote count and vote average
