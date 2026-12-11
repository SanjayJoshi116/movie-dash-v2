## ADDED Requirements

### Requirement: Stats charts state their coverage
A chart on the People, Ratings, Runtime or Box Office tab that leaves out movies whose value is unknown (no rating, no runtime, no revenue, no budget, no release year) or that don't meet its vote rule SHALL say how many movies in scope it is based on, below its title, in the form "Based on N of T movies <condition>". The statement SHALL be omitted when no movie in scope is left out. It SHALL also appear in the chart's exported image and in its data table caption. When a ranking leaves out categories for having too few films, the statement SHALL say so.

#### Scenario: Box office coverage
- **WHEN** 919 of the 1,989 movies in scope have a known revenue
- **THEN** "Average Box Office Revenue by Genre" reads "Based on 919 of 1,989 movies with known revenue" below its title

#### Scenario: Nothing left out
- **WHEN** every movie in scope has a known runtime
- **THEN** "Top 50 Longest Films" shows no coverage statement

#### Scenario: Scope changes the numbers
- **WHEN** the Stats scope is narrowed to 2010–2019
- **THEN** each coverage statement counts only movies in that scope

#### Scenario: Exported image
- **WHEN** the user downloads a chart with a coverage statement as PNG
- **THEN** the image shows the statement under the title and scope lines

### Requirement: Average charts show their sample sizes
Every chart on the People, Ratings, Runtime or Box Office tab that plots an average SHALL show, for each bar or point, how many movies the average is based on: in its tooltip, and as a column of the chart's data table and its CSV download.

#### Scenario: Tooltip
- **WHEN** the user hovers the "Drama" bar of "Average Vote by Genre" and 662 rated Drama movies are in scope
- **THEN** the tooltip shows the average and "662 films"

#### Scenario: Data table
- **WHEN** the user shows the data of "Average Vote by Year"
- **THEN** each year row lists its average vote and its number of rated films

### Requirement: Category average rankings need enough films
A chart that ranks categories by an average ("Average Vote by Genre", "Average Vote by Language", "Average Box Office Revenue by Genre") SHALL include only categories with at least 5 movies whose value is known, unless fewer than 3 categories in scope meet that minimum, in which case every category with a known value SHALL be included. The minimum SHALL NOT depend on a movie's vote count. Averages over an ordered axis (release year, runtime length, decade) SHALL have no minimum.

#### Scenario: Small genre left out
- **WHEN** Western has 3 rated movies and at least 3 genres have 5 or more
- **THEN** Western does not appear in "Average Vote by Genre", and the coverage statement says categories with fewer than 5 films are left out

#### Scenario: Small catalogue
- **WHEN** only 2 genres have 5 or more rated movies in scope
- **THEN** "Average Vote by Genre" includes every genre with a rated movie

#### Scenario: Few-vote language kept
- **WHEN** a language has 265 rated movies, of which 5 have 50 or more votes
- **THEN** its average in "Average Vote by Language" is based on all 265

#### Scenario: Sparse year
- **WHEN** a release year has 1 rated movie
- **THEN** "Average Vote by Year" still plots that year, with "1 film" in its tooltip
