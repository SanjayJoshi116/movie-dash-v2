# catalogue-maintenance Specification

## Purpose

Keeps a catalogue current and tidy at scale: refresh rows from TMDB, and delete many movies in one operation instead of one file rewrite per movie.

## Requirements

### Requirement: Movies can be refreshed from TMDB
`POST /api/movies/refresh` SHALL accept 1 to 50 movie ids, re-fetch each from TMDB and replace that row's TMDB-derived values with the fetched ones, keeping the row's position, its `Movie ID` and every column the import does not produce. A value TMDB returns as missing SHALL NOT replace an existing non-empty value. All refreshed rows SHALL be written in a single file rewrite, and the response SHALL report each id as `refreshed`, `not_found` (not in the catalogue or not on TMDB) or `failed`. Ids that fail SHALL leave their rows unchanged.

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

### Requirement: Many movies can be deleted at once
`POST /api/movies/bulk-delete` SHALL accept 1 to 200 ids, remove every row with those ids in a single file rewrite, and respond with the ids deleted and the ids not found. If the rewrite fails, no row SHALL be removed.

#### Scenario: Bulk delete
- **WHEN** the user selects 5 movies in the table and confirms Delete
- **THEN** all 5 are gone from the file and the list after one request, and the selection is cleared

### Requirement: The UI offers refresh and bulk actions
The Movies table view SHALL let the user select rows and run Refresh from TMDB or Delete on the selection (Delete after confirmation). The movie drawer SHALL offer Refresh from TMDB for its movie. After each action the catalogue SHALL refresh in place, and the UI SHALL summarise per-movie failures.

#### Scenario: Refresh from the drawer
- **WHEN** the user clicks Refresh from TMDB in a movie's drawer
- **THEN** the drawer and the list show the updated values without a page reload
