## MODIFIED Requirements

### Requirement: Movies can be refreshed from TMDB
`POST /api/movies/refresh` SHALL accept 1 to 50 movie ids, re-fetch each from TMDB and replace that row's TMDB-derived values with the fetched ones, the extended columns (`IMDb ID`, `Original Title`, `Overview`, `Tagline`, `Collection`, `Spoken Languages`, `Writer`, `Music Director`, `Trailer URL`, `Certification`, `Streaming (IN)`) included, keeping the row's position, its `Movie ID`, its `Date Added` and every column the import does not produce. A value TMDB returns as missing SHALL NOT replace an existing non-empty value. A refresh SHALL NOT add a column to the file. All refreshed rows SHALL be written in a single file rewrite, and the response SHALL report each id as `refreshed`, `not_found` (not in the catalogue or not on TMDB) or `failed`. Ids that fail SHALL leave their rows unchanged.

#### Scenario: Vote average updated
- **WHEN** a movie's stored vote average is 7.1, TMDB now reports 7.4, and the user refreshes it
- **THEN** the stored row's vote average is 7.4 and its other user-added columns are unchanged

#### Scenario: Partial failure
- **WHEN** three movies are refreshed and TMDB fails for one of them
- **THEN** two rows are updated, the third is unchanged, and the response reports `refreshed`, `refreshed`, `failed`

#### Scenario: Empty value doesn't erase data
- **WHEN** TMDB returns no revenue for a movie that has a stored revenue
- **THEN** the stored revenue is kept

#### Scenario: Too many ids
- **WHEN** 51 ids are sent
- **THEN** the response is `400` and nothing is fetched

#### Scenario: Blank extended columns are filled
- **WHEN** a stored row has an empty `Trailer URL` and `Writer`, the file's header has both columns, TMDB has a trailer and writers for the movie, and the user refreshes it
- **THEN** the stored row's `Trailer URL` and `Writer` are filled

#### Scenario: Date Added is never changed
- **WHEN** a row whose `Date Added` is `2026-12-01 19:28` is refreshed a week later
- **THEN** its `Date Added` is still `2026-12-01 19:28`, and a row whose `Date Added` is empty stays empty

#### Scenario: Streaming no longer offered
- **WHEN** a movie has a stored `Streaming (IN)` value and TMDB now lists no Indian subscription, free or ad-supported provider
- **THEN** the stored value is kept
