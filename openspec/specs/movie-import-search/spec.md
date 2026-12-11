# movie-import-search Specification

## Purpose

Defines how Add Movie finds films to import from TMDB: by title, by a person who acted in or directed them, and how the user picks the right person when a name is ambiguous.
## Requirements
### Requirement: Person searches offer the matching people
A person search SHALL return up to 5 matching people, each with an id, name, known-for titles, department and profile image URL when TMDB has one, together with the films of the selected person. The selected person SHALL be the one named by `personId` when the request gives one, and the first match otherwise. The existing `actor` parameter SHALL keep working as the person query.

#### Scenario: Ambiguous name
- **WHEN** the user searches the person "Chris" and TMDB matches several people
- **THEN** the response lists up to 5 people and the films of the first

#### Scenario: Choosing another person
- **WHEN** the user picks the second listed person
- **THEN** the results show that person's films and the people list is unchanged

#### Scenario: No match
- **WHEN** no person matches
- **THEN** the response has empty `people` and empty `results`

### Requirement: Films can be found by director
A person search SHALL accept a role of cast (default) or director. For director it SHALL list the films where the person is credited with the job Director, each film once, ranked by popularity and narrowed by the title text and release year when given, like cast searches.

#### Scenario: Director search
- **WHEN** the user searches person "Greta Gerwig" with role Director
- **THEN** the results are films she directed, not films she acted in

### Requirement: Add Movie lets the user pick the person and role
The Add Movie dialog SHALL let the user choose Actor or Director for the person field. After a person search, it SHALL say whose films are shown and offer the other matching people as choices that re-run the search for that person.

#### Scenario: Switching person in the dialog
- **WHEN** the dialog shows "Showing films for Chris Evans" and the user picks "Chris Pratt"
- **THEN** the results update to Chris Pratt's films and "Showing films for Chris Pratt" is announced

### Requirement: The import dialog credits TMDB
The dialog for searching and importing movies SHALL show the notice "This product uses the TMDB API but is not endorsed or certified by TMDB" whenever it is open, with a link to TMDB's website that opens in a new tab without giving the new page access to the app's window. The notice SHALL be readable in both themes.

#### Scenario: Dialog open
- **WHEN** the user opens Add Movie
- **THEN** the dialog's footer shows the TMDB notice next to its Close button

#### Scenario: TMDB link
- **WHEN** the user activates the TMDB link in the notice
- **THEN** themoviedb.org opens in a new tab and the app stays where it was

#### Scenario: Light theme
- **WHEN** the dialog is open in light theme
- **THEN** the notice text contrasts at least 4.5:1 with the dialog background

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
