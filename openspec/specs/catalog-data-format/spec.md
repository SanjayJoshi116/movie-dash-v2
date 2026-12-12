# catalog-data-format Specification

## Purpose

Defines the canonical value format of movie catalogue fields, so every tool that writes the catalogue produces the same shape. It also defines how the application reads missing and legacy values.

## Requirements

### Requirement: Multi-valued fields list every value, comma-separated
The application SHALL store `Genres`, `Actors/Actresses`, `Production Company` and `Production Country` as the full names of all values, joined by a comma and a space. Production countries SHALL use full country names, not ISO codes. Because the list has no escaping, a comma inside a single name (and the spaces around it) SHALL be replaced with one space, and names that are blank SHALL be left out.

#### Scenario: Co-production imported in-app
- **WHEN** a movie produced in the United Kingdom and the United States is imported
- **THEN** its `Production Country` is stored as `United Kingdom, United States of America`

#### Scenario: Company name containing a comma
- **WHEN** a movie whose production companies are `Example Films, Inc.` and `Studio B` is imported
- **THEN** its `Production Company` is stored as `Example Films Inc., Studio B`, which the charts count as two companies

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

### Requirement: Imports fill the extended catalogue columns
An import SHALL build these columns from the same single TMDB response as the rest of the row, and SHALL store each one only when the catalogue file's header contains it (no column is added to an existing file):

- `IMDb ID`, `Original Title`, `Tagline`: the movie's IMDb id, original title and tagline, each on one line (every run of whitespace replaced by one space, ends trimmed), like `Collection`.
- `Overview`: the overview with every run of whitespace (line breaks included) replaced by one space.
- `Collection`: the name of the collection the movie belongs to.
- `Spoken Languages`: each spoken language's English name (its native name when there is no English name), as a multi-valued field.
- `Writer`: crew members whose job is `Screenplay`, `Writer`, `Story`, `Dialogue`, `Author` or `Novel`; `Music Director`: crew members whose job is `Original Music Composer`, `Music`, `Music Director` or `Composer`. Each is a multi-valued field of the first three distinct names in crew order.
- `Trailer URL`: `https://www.youtube.com/watch?v=<key>` for one YouTube video that has a key, preferring type `Trailer` over other types and then official over unofficial, keeping TMDB's order among equals.
- `Certification`: the first non-blank certification among the movie's releases in India, else in the United States, trimmed and written `<certification> (<country code>)`, e.g. `UA (IN)` or `PG-13 (US)`.
- `Streaming (IN)`: the distinct names of the providers offering the movie in India by subscription, then free, then with ads, as a multi-valued field. Rent and buy offers are not listed.

Multi-valued fields here follow the same rule as the other multi-valued fields (joined with `, `, a comma inside a name replaced by a space, blank names left out). A value TMDB does not have SHALL be stored as empty. A missing or malformed part of the response SHALL leave only the columns built from it empty and SHALL NOT fail the import.

#### Scenario: Full details
- **WHEN** a movie with an IMDb id, a tagline, a collection, two spoken languages, writers, a composer, a YouTube trailer, an Indian certification and Indian subscription providers is imported into a file whose header has all the extended columns
- **THEN** every one of those columns is filled in the stored row

#### Scenario: More than three writers
- **WHEN** the crew lists five different people with writing jobs, one of them under two jobs
- **THEN** `Writer` holds the first three distinct names in crew order

#### Scenario: Trailer preferred over other videos
- **WHEN** the videos are a YouTube teaser, an unofficial YouTube trailer, an official YouTube trailer and a Vimeo trailer, in that order
- **THEN** `Trailer URL` is the official YouTube trailer's watch URL

#### Scenario: No Indian certification
- **WHEN** the movie's Indian releases have blank certifications and a United States release is rated `PG-13`
- **THEN** `Certification` is `PG-13 (US)`

#### Scenario: Rent-only in India
- **WHEN** the movie can only be rented or bought in India
- **THEN** `Streaming (IN)` is empty

#### Scenario: Overview with line breaks
- **WHEN** the overview contains line breaks and repeated spaces
- **THEN** the stored `Overview` is one line with single spaces

#### Scenario: Name containing a comma
- **WHEN** a provider or writer name contains a comma
- **THEN** the comma is replaced by a space in the stored value, so the list still splits into the right names

#### Scenario: Videos part unusable
- **WHEN** TMDB returns the movie details but the videos part is missing or not an object
- **THEN** the movie is imported with an empty `Trailer URL` and its other columns filled

#### Scenario: File without the extended columns
- **WHEN** a movie is imported into a file whose header has none of the extended columns
- **THEN** the file's header is unchanged and the row has no cells for them

### Requirement: Date Added records when a movie was imported
An import SHALL store the time of the import in `Date Added`, as local time in the form `YYYY-MM-DD HH:mm`, when the file's header has that column. No other operation SHALL set or change a stored `Date Added`.

#### Scenario: Import stamps the time
- **WHEN** a movie is imported at 19:28 local time on 1 December 2026 into a file whose header has `Date Added`
- **THEN** the stored row's `Date Added` is `2026-12-01 19:28`

#### Scenario: Restore keeps the original time
- **WHEN** a movie is deleted and then restored with Undo
- **THEN** its `Date Added` is the value it had before the delete

### Requirement: A new catalogue file has the full column set
A catalogue file created by the application SHALL have this header, in this order: `Movie ID`, `Name`, `Language`, `Runtime`, `Release Year`, `Genres`, `Director`, `Actors/Actresses`, `Production Company`, `Production Country`, `Box Office Revenue`, `Budget`, `Popularity Score`, `Vote Average`, `Vote Count`, `Keywords/Tags`, `Release Date`, `Date Added`, `IMDb ID`, `Original Title`, `Overview`, `Collection`, `Music Director`, `Writer`, `Tagline`, `Spoken Languages`, `Poster URL`, `Trailer URL`, `Certification`, `Streaming (IN)`. The committed template file SHALL have the same header.

#### Scenario: First import creates the file
- **WHEN** a movie is imported and no catalogue file exists yet
- **THEN** the new file's header is the 30 columns above, in that order, and the row's values are stored under them

#### Scenario: Template matches
- **WHEN** the template file is copied to become the catalogue
- **THEN** its header equals the header of a file the application creates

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
