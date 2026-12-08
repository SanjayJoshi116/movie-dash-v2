## ADDED Requirements

### Requirement: The catalogue file's location is configurable
The server SHALL read and write the catalogue at the path given by the `MOVIES_CSV` environment variable. When the variable is unset or blank it SHALL use `src/movies.csv` under the working directory. A relative path SHALL be resolved against the working directory. Everything the server keeps beside the catalogue (pre-rewrite backups, temporary files) and the raw file download SHALL use the configured file. A configured file that does not exist yet SHALL behave like a missing default file: an empty catalogue, created by the first import. When the variable is set, the server SHALL name the resolved file in its startup output.

#### Scenario: Default location
- **WHEN** the server starts with `MOVIES_CSV` unset
- **THEN** it serves and writes `src/movies.csv` under the working directory

#### Scenario: Absolute path outside the project
- **WHEN** `MOVIES_CSV` is an absolute path to a catalogue file in another folder
- **THEN** the catalogue list comes from that file, an import appends to it, and `src/movies.csv` is neither read nor written

#### Scenario: Relative path
- **WHEN** `MOVIES_CSV` is `data/movies.csv`
- **THEN** the server uses `data/movies.csv` under the working directory

#### Scenario: Blank value
- **WHEN** `MOVIES_CSV` is set to an empty or whitespace-only value
- **THEN** the server uses the default location

#### Scenario: Backups follow the file
- **WHEN** `MOVIES_CSV` points to a file in another folder and a movie is deleted
- **THEN** the pre-rewrite backup is written in a `.backups` folder beside that file, and the raw download returns that file

#### Scenario: File not created yet
- **WHEN** `MOVIES_CSV` names a file that does not exist in a folder that does
- **THEN** the server starts with an empty catalogue, and the first import creates the file
