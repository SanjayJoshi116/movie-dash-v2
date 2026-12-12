## ADDED Requirements

### Requirement: Concurrent catalogue operations are tested as random sequences
The server test suite SHALL run reproducible random sequences of concurrent catalogue operations —
adding, deleting one or many, restoring, refreshing and listing movies, together with another program
appending to or rewriting the catalogue file — with file operations paused at varying points. After
every step it SHALL check that the file and the listed catalogue agree, that no movie id appears
twice, that no row written by another program is lost unless the application was asked to delete
it, that a deleted movie stays deleted unless restored, and that no temporary file is left behind
and no more backups are kept than the limit. A failure SHALL report the seed and the step so it can
be replayed.

#### Scenario: An ordering regression
- **WHEN** a change lets a reload run between an import's file append and its in-memory update
- **THEN** the sequence test fails on a step where the listed catalogue holds a row twice or misses one, and prints the seed

#### Scenario: Another program edits the file during a bulk delete
- **WHEN** a generated step appends a row to the file while a bulk delete of other movies is writing
- **THEN** after the step the appended row is in both the file and the listed catalogue

#### Scenario: Deterministic
- **WHEN** the suite runs twice without a seed given
- **THEN** both runs execute the same sequences
