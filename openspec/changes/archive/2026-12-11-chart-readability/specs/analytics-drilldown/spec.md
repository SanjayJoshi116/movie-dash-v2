## MODIFIED Requirements

### Requirement: The heatmap shows shares and drills down
The Decade × Genre heatmap SHALL offer three value modes: the count of movies, the share of the decade's movies, and the share of the genre's movies; cell colour and tooltip SHALL follow the shown mode. Cell colours SHALL come from the theme's sequential ramp, a higher value always drawn with more contrast against the page background. A cell with no movies SHALL be drawn without fill, distinguishable from a cell with few movies. A key next to the chart SHALL show the ramp from the lowest to the highest non-zero value shown, labelled in the current mode's unit, with a separate swatch for empty cells. Activating a cell with at least one movie SHALL open the Movies page filtered to that genre and decade, within the Stats scope. Cells with no movies SHALL NOT be drill-down targets.

#### Scenario: Share of decade
- **WHEN** the user switches the heatmap to share of decade
- **THEN** each cell's tooltip shows the percentage of that decade's movies that have the genre

#### Scenario: Cell drill-down
- **WHEN** the user clicks the Drama cell of the 1990s holding 14 movies
- **THEN** the Movies page lists the 14 Drama movies released 1990–1999

#### Scenario: Empty cell
- **WHEN** the pointer is over a cell with no movies
- **THEN** it shows no pointer cursor and clicking it does nothing

#### Scenario: Empty versus few
- **WHEN** one cell has 0 movies and another has 1
- **THEN** the 0 cell has no fill and the 1 cell has the ramp's lightest fill

#### Scenario: Key follows the mode
- **WHEN** the heatmap shows counts from 0 to 120 (lowest non-empty cell 1), and the user then switches to share of decade with cells from 2% to 38%
- **THEN** the key first reads from 1 movie to 120 movies, then from 2% to 38%, and its empty swatch stands for 0

## ADDED Requirements

### Requirement: Doughnut charts show each segment's share
A doughnut chart's tooltip SHALL give the segment's value and its share of the chart's total, including "Other", rounded to a whole percent, and its data table SHALL include the share.

#### Scenario: Genre share
- **WHEN** the Dashboard genre chart totals 1,960 and the user hovers "Drama" with 412
- **THEN** the tooltip reads "Drama: 412 (21%)"

#### Scenario: Share in the table
- **WHEN** the user shows the data of "Movies by Production Company"
- **THEN** each row lists the company's count and its share

### Requirement: Ranked bar charts label every bar
A horizontal bar chart SHALL label every bar on its category axis. It SHALL be tall enough to do so unless a height is given. A label longer than 28 characters SHALL be shortened with "…", and the full label SHALL remain in the tooltip and the data table.

#### Scenario: Fifty films
- **WHEN** "Top 50 Longest Films" shows 50 bars
- **THEN** all 50 film names appear on its axis

#### Scenario: Long name
- **WHEN** a film's name has 40 characters
- **THEN** its axis label shows the first part followed by "…", and its tooltip shows the full name
