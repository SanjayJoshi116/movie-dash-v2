## MODIFIED Requirements

### Requirement: Stats rating averages leave out unrated movies
Every average-rating figure on the Stats tabs (by director, actor, genre, language, release year and runtime length) SHALL count only movies with a vote average above 0. Unrated movies SHALL NOT lower an average or count toward a minimum-films threshold. A category with no rated movies SHALL NOT be plotted as an average of 0.

#### Scenario: Director with an unrated film
- **WHEN** a director has one film rated 8.0 and one unrated film (vote average 0)
- **THEN** the director does not appear in "Highest Rated Directors (2+ films)", and no rating chart shows them with an average of 4.0

#### Scenario: Language averages
- **WHEN** some movies have no language, or a language has only unrated movies
- **THEN** "Average Vote by Language" has no "Unknown" bar and no bar with an average of 0

## ADDED Requirements

### Requirement: The Runtime tab shows how long the films are
The Stats tab for runtime SHALL be named "Runtime" and SHALL keep the address `?tab=runtime`. It SHALL show a "Runtime Distribution" chart counting the movies in scope with a known runtime in each runtime bucket (the same buckets as "Avg Vote by Runtime Length"). Clicking a bucket SHALL drill down to that runtime range, listing exactly the movies it counts. The tab SHALL NOT show country or genre charts.

#### Scenario: Distribution counts
- **WHEN** 846 movies in scope run 120 to 149 minutes
- **THEN** the "120–150 min" bar of "Runtime Distribution" shows 846

#### Scenario: Bucket drill-down
- **WHEN** the user clicks the "90–120 min" bar
- **THEN** the Movies page lists the movies with a runtime from 90 to 119 minutes, as many as the bar showed

#### Scenario: Old link
- **WHEN** the user opens `/stats?tab=runtime`
- **THEN** the Runtime tab is shown

### Requirement: Country counts are on the Overview tab
The Overview tab SHALL show "Movies by Country" as a bar chart with the 7 largest production countries plus "Other", each in a distinct colour, counting a co-production toward each of its countries. Clicking a named country SHALL drill down by that country; "Other" SHALL NOT be a drill-down target.

#### Scenario: Co-production
- **WHEN** a movie is produced in "United Kingdom, United States of America"
- **THEN** it counts toward both bars, and no bar is named "United Kingdom, United States of America"

#### Scenario: Country drill-down
- **WHEN** the user clicks the "France" bar showing 12
- **THEN** the Movies page lists the 12 movies in scope produced in France

### Requirement: Language averages are a ranked bar chart
"Average Vote by Language" SHALL be a bar chart sorted by average, highest first, naming each language by its full name. Clicking a language SHALL drill down by that language.

#### Scenario: Sorted bars
- **WHEN** Japanese averages 7.8 and English 6.8
- **THEN** the Japanese bar comes before the English bar

#### Scenario: Language drill-down
- **WHEN** the user clicks the "Japanese" bar
- **THEN** the Movies page lists the movies in scope whose language is Japanese

### Requirement: Box Office shows losses and budget against revenue
The Box Office tab SHALL show "Biggest Flops": the 20 movies with the largest loss (revenue minus budget below zero) among movies with a known revenue and a budget of at least $100K, largest loss first, in the loss colour. It SHALL show "Budget vs Revenue": a scatter of every movie in scope with both values known, on logarithmic axes, with a break-even line (revenue equals budget) and a line at revenue 2.5 times budget, each labelled. Bars and points of both charts SHALL open the film's details drawer.

#### Scenario: No losses in scope
- **WHEN** no movie in scope earned less than its budget
- **THEN** "Biggest Flops" shows no bars and says no movie in scope lost money

#### Scenario: Small-budget loss left out
- **WHEN** a movie had a $50K budget and $10K revenue
- **THEN** it does not appear in "Biggest Flops"

#### Scenario: Reading the scatter
- **WHEN** a movie had a $100M budget and $80M revenue
- **THEN** its point lies below the break-even line

#### Scenario: Opening a flop
- **WHEN** the user clicks the first bar of "Biggest Flops"
- **THEN** the details drawer opens for the movie with the largest loss

### Requirement: Revenue by genre is a median
The Box Office tab SHALL rank genres by their median revenue in "Median Box Office Revenue by Genre", over movies with a known revenue. The tooltip and the data table SHALL also give each genre's mean revenue and number of films. Clicking a genre SHALL drill down by that genre.

#### Scenario: Blockbuster skew
- **WHEN** a genre has revenues of $10M, $20M, $30M and $2B
- **THEN** its bar shows a median of $25M, and its tooltip also shows a mean of $515M and 4 films

### Requirement: People shows frequent director–actor pairs
The People tab SHALL show "Frequent Director × Actor Pairs": the 15 director–actor pairs with the most films in scope that list both, each with at least 2 shared films, most first; a director credited as an actor in their own film SHALL NOT form a pair. Clicking a pair SHALL drill down to the movies with that director and that actor.

#### Scenario: Recurring pair
- **WHEN** a director made 8 films in scope with the same lead actor
- **THEN** the pair appears with 8 films

#### Scenario: Director acting in own film
- **WHEN** a director is also listed as an actor in 11 of their films
- **THEN** no pair names that person twice

#### Scenario: Pair drill-down
- **WHEN** the user clicks a pair showing 8 films
- **THEN** the Movies page lists those 8 films, filtered by both the director and the actor
