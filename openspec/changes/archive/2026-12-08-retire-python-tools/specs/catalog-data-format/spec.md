## MODIFIED Requirements

### Requirement: Multi-valued fields list every value, comma-separated
The application SHALL store `Genres`, `Actors/Actresses`, `Production Company` and `Production Country` as the full names of all values, joined by a comma and a space. Production countries SHALL use full country names, not ISO codes. Because the list has no escaping, a comma inside a single name (and the spaces around it) SHALL be replaced with one space, and names that are blank SHALL be left out.

#### Scenario: Co-production imported in-app
- **WHEN** a movie produced in the United Kingdom and the United States is imported
- **THEN** its `Production Country` is stored as `United Kingdom, United States of America`

#### Scenario: Company name containing a comma
- **WHEN** a movie whose production companies are `Example Films, Inc.` and `Studio B` is imported
- **THEN** its `Production Company` is stored as `Example Films Inc., Studio B`, which the charts count as two companies

## ADDED Requirements

### Requirement: Imports store keywords only when the file has the column
An import SHALL store every TMDB keyword name in `Keywords/Tags`, joined with `, ` under the same comma rule as the other multi-valued fields. It SHALL write `Keywords/Tags` only when the catalogue file's header contains that column, and SHALL NOT add the column to an existing file.

#### Scenario: Import fills keywords
- **WHEN** a movie whose TMDB keywords are `heist` and `new york` is imported into a file whose header has `Keywords/Tags`
- **THEN** the stored row's `Keywords/Tags` is `heist, new york`

#### Scenario: File without the column
- **WHEN** a movie is imported into a file whose header lacks `Keywords/Tags`
- **THEN** the file's header is unchanged and the row has no keywords cell

#### Scenario: Keywords unavailable
- **WHEN** TMDB returns the movie details but no usable keywords part
- **THEN** the movie is imported with an empty `Keywords/Tags`

## REMOVED Requirements

### Requirement: All writers store the same values for the same movie
**Reason**: `movie-search.py` is deleted, so there is one writer and nothing to keep in step.
**Migration**: The keyword rules continue as "Imports store keywords only when the file has the column". The header of a newly created file is defined by "A new catalogue file has the full column set" (added by `import-extended-columns`).
