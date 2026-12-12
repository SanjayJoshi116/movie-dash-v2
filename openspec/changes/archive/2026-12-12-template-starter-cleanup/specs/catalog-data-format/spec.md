## ADDED Requirements

### Requirement: The template is a clean starter catalogue
The committed template file SHALL store its values in the canonical format the application writes: multi-valued fields, `Keywords/Tags` included, joined with `, `. Its sample rows SHALL use movie ids from 9000001 upward, a range no TMDB film has, and SHALL hold no external URLs (a blank `Poster URL`, `Trailer URL` and other link columns).

#### Scenario: Template keywords use the import's format
- **WHEN** the template's `Keywords/Tags` cells are read
- **THEN** each is a `, `-joined list of names, as an import would store it

#### Scenario: Sample rows don't claim real films
- **WHEN** the template is copied to become the catalogue and the user searches TMDB in Add Movie
- **THEN** no TMDB result is shown as already added because of a sample row

#### Scenario: Template causes no network requests
- **WHEN** the app shows the template catalogue
- **THEN** no poster or other request leaves the machine for its rows, and each row shows the poster placeholder
