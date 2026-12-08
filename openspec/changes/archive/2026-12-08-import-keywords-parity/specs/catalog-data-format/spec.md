## ADDED Requirements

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
