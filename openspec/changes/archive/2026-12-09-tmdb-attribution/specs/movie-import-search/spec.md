## ADDED Requirements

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
