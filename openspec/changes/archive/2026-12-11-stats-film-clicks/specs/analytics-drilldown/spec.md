## ADDED Requirements

### Requirement: Film charts open the film
On the Stats page, a chart element that stands for one film SHALL open that film's details drawer when activated: the bars of "Top 50 Longest Films", "Top 20 Highest Grossing Films", "Top 20 Highest Budget Films", "Top 20 Most Profitable Films" and the ROI ranking, and the points of the vote count vs vote average scatter. Such elements SHALL show a pointer cursor. Two films with the same name SHALL each open their own film.

#### Scenario: Opening the longest film
- **WHEN** the user clicks the first bar of "Top 50 Longest Films"
- **THEN** the details drawer opens for the film with the longest runtime in scope

#### Scenario: Opening a scatter point
- **WHEN** the user clicks a point of the vote count vs vote average scatter
- **THEN** the details drawer opens for the film that point plots

#### Scenario: Same-named films
- **WHEN** two films named "Hamlet" appear in "Top 20 Highest Grossing Films"
- **THEN** each bar opens the drawer for its own film

### Requirement: People and company charts drill down
The bars of "Top 15 Actors & Actresses" and "Highest Rated Actors & Actresses" SHALL drill down to the Movies page filtered by that actor, and the segments of "Movies by Production Company" SHALL drill down by that company, within the Stats scope like every Stats drill-down. "Other" SHALL NOT be a drill-down target.

#### Scenario: Actor drill-down
- **WHEN** the user clicks an actor's bar in "Top 15 Actors & Actresses" showing 7 appearances
- **THEN** the Movies page lists the 7 films in scope with that actor

#### Scenario: Company drill-down within a scope
- **WHEN** Stats is narrowed to 2000–2009 and the user clicks a company segment
- **THEN** the Movies page lists that company's films released in 2000–2009

#### Scenario: Other segment
- **WHEN** the user hovers the "Other" segment of "Movies by Production Company"
- **THEN** no pointer cursor shows and clicking it does nothing

### Requirement: The vote scatter shows which ratings stand on too few votes
The vote count vs vote average scatter SHALL use a logarithmic vote-count axis, and, while the minimum-votes rule of the top-rated rankings applies, SHALL shade the region below that minimum and label it with the minimum ("Fewer than 50 votes"). When the rule is dropped (too few films meet it), no region SHALL be shaded.

#### Scenario: Wide vote range
- **WHEN** the films in scope have vote counts from 1 to 36,854
- **THEN** the vote-count axis ticks grow by powers of ten and the points spread across the width

#### Scenario: Trust band
- **WHEN** enough films have 50 or more votes for the rule to apply
- **THEN** the area left of 50 votes is shaded and labelled "Fewer than 50 votes"

#### Scenario: Small catalogue
- **WHEN** fewer films meet the vote minimum than the rule needs
- **THEN** the scatter shows no shaded band
