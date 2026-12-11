## ADDED Requirements

### Requirement: Search results identify the film
Each search result SHALL carry, besides its id, title, year, language and poster, TMDB's overview (shortened to at most 300 characters), its vote average when TMDB reports at least one vote, and its original title when it differs from the title. The Add Movie dialog SHALL show the overview in at most two lines, the vote average and the original title next to the year and language. Missing values SHALL be left out.

#### Scenario: Two films with the same title
- **WHEN** the user searches "Dune" and TMDB returns the 1984 and the 2021 film
- **THEN** each result shows its year, vote average and the start of its overview

#### Scenario: Foreign-language film
- **WHEN** a result's original title is "La La Land" and its title is "La La Land"
- **THEN** no original title is shown; for "Amélie" with original title "Le Fabuleux Destin d'Amélie Poulain" the original title is shown

### Requirement: A film can be looked up by its TMDB or IMDb link
When the Movie name field holds a TMDB movie address (`themoviedb.org/movie/<number>…`), an IMDb title address (`imdb.com/title/tt<digits>…`) or an IMDb id (`tt` followed by 7 or more digits), the search SHALL look up exactly that film and return it as the only result (or no result when TMDB doesn't know it), ignoring the person and year fields, and the dialog SHALL say the film was looked up by link. Any other text, including a bare number, SHALL be searched as a title. The server SHALL accept such lookups only with a positive whole-number TMDB id or a `tt`-digits IMDb id and reject other values with 400.

#### Scenario: Paste a TMDB link
- **WHEN** the user pastes `https://www.themoviedb.org/movie/603-the-matrix` and searches
- **THEN** the only result is The Matrix (1999), which can be imported

#### Scenario: IMDb id
- **WHEN** the user types `tt0133093` and searches
- **THEN** the only result is The Matrix (1999)

#### Scenario: Title that is a number
- **WHEN** the user searches `1917`
- **THEN** the dialog shows title matches for "1917"

#### Scenario: Unknown IMDb id
- **WHEN** the user searches an IMDb id TMDB has no movie for
- **THEN** the dialog shows no results and says nothing matched that link

### Requirement: An imported film can be opened from the dialog
After a result is imported (or is already in the catalogue), the dialog SHALL offer a "View" control for it that closes the dialog and opens that movie's details on the Movies page.

#### Scenario: View after import
- **WHEN** the user imports a film and activates "View" next to it
- **THEN** the dialog closes and the film's details are open, with `movie=<id>` in the address
