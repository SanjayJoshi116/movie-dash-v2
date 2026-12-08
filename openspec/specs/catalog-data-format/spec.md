# catalog-data-format Specification

## Purpose

Defines the canonical value format of movie catalogue fields, so every tool that writes the catalogue produces the same shape. It also defines how the application reads missing and legacy values.

## Requirements

### Requirement: Multi-valued fields list every value, comma-separated
Every catalogue writer SHALL store `Genres`, `Actors/Actresses`, `Production Company` and `Production Country` as the full names of all values, joined by a comma and a space. Production countries SHALL use full country names, not ISO codes. Because the list has no escaping, a writer SHALL replace a comma inside a single name (and the spaces around it) with one space, and SHALL leave out names that are blank.

#### Scenario: Co-production imported in-app
- **WHEN** a movie produced in the United Kingdom and the United States is imported
- **THEN** its `Production Country` is stored as `United Kingdom, United States of America`

#### Scenario: Company name containing a comma
- **WHEN** a movie whose production companies are `Example Films, Inc.` and `Studio B` is added by any writer
- **THEN** its `Production Company` is stored as `Example Films Inc., Studio B`, which the charts count as two companies

#### Scenario: Same movie added by the Python tool
- **WHEN** the same movie is added using the bundled search tool
- **THEN** its stored `Production Country` value is identical to the in-app import's

### Requirement: Missing values are stored as empty
Every catalogue writer SHALL store a missing value as an empty field. Placeholder text such as `N/A` MUST NOT be written.

#### Scenario: Movie without a director
- **WHEN** a movie with no credited director is added by any writer
- **THEN** its `Director` field is empty

### Requirement: Legacy placeholder values read as missing
The application SHALL treat a stored field value of exactly `N/A` as missing everywhere the value is shown or aggregated.

#### Scenario: Legacy N/A director
- **WHEN** the catalogue contains rows whose `Director` is `N/A`
- **THEN** no director named "N/A" appears in any chart, filter option or drill-down

### Requirement: Analytics count each value of a multi-valued field
Charts that break the catalogue down by production country or production company SHALL count a movie once toward each listed value.

#### Scenario: Country breakdown
- **WHEN** a movie's `Production Country` is `United Kingdom, United States of America`
- **THEN** it adds one to "United Kingdom" and one to "United States of America", and no combined category appears

### Requirement: All writers store the same values for the same movie
The in-app import and `movie-search.py` SHALL produce the same value in every catalogue column they both write for a given TMDB movie, `Keywords/Tags` included. `Keywords/Tags` SHALL list every TMDB keyword name, joined with `, ` under the same comma rule as the other multi-valued fields. The import SHALL write `Keywords/Tags` only when the catalogue file's header contains that column, and SHALL NOT add the column to an existing file. A file created by the import SHALL have the catalogue columns in order followed by `Keywords/Tags`, as files created by the offline tools do.

#### Scenario: Import fills keywords
- **WHEN** a movie whose TMDB keywords are `heist` and `new york` is imported into a file whose header has `Keywords/Tags`
- **THEN** the stored row's `Keywords/Tags` is `heist, new york`

#### Scenario: File without the column
- **WHEN** a movie is imported into a file whose header lacks `Keywords/Tags`
- **THEN** the file's header is unchanged and the row has no keywords cell

#### Scenario: New file gets the column
- **WHEN** a movie is imported and no catalogue file exists yet
- **THEN** the new file's header is the catalogue columns in order followed by `Keywords/Tags`, and the row's keywords are stored

#### Scenario: Keywords unavailable
- **WHEN** TMDB returns the movie details but no usable keywords part
- **THEN** the movie is imported with an empty `Keywords/Tags`

#### Scenario: Writers agree
- **WHEN** the same TMDB details, credits and keywords are given to the in-app import and to `movie-search.py`
- **THEN** both produce identical values for every column they share
