# catalogue-recovery Specification

## Purpose

Lets the user recover from a mistaken or lossy catalogue change: backups before every full rewrite, a raw download of the file, and undo for deletes.

## Requirements

### Requirement: Full rewrites are preceded by a backup
Before replacing the catalogue file with a regenerated copy, the server SHALL copy it into a `.backups` folder beside it under a sortable timestamp, keeping the newest 5 ordinary backups. If the copy fails, the rewrite SHALL NOT happen and the mutation fails with its usual storage error. Bulk refresh and bulk delete SHALL accept an optional operation id: the first backup for an id not seen before SHALL be pinned (named apart, newest 3 kept); a malformed id SHALL get `400` before any write.

#### Scenario: Delete leaves a backup of the previous file
- **WHEN** a movie is deleted from a catalogue file
- **THEN** `.backups/` holds a byte-identical copy of the file as it was before the delete

#### Scenario: Only five backups are kept
- **WHEN** a sixth rewrite happens while five ordinary backups exist
- **THEN** the oldest ordinary backup is removed and five remain

#### Scenario: Backup failure blocks the rewrite
- **WHEN** the backup copy fails (for example, the folder is not writable)
- **THEN** the delete responds `500 "Failed to delete movie"` and the catalogue file is unchanged

#### Scenario: Appends do not create backups
- **WHEN** a movie is imported (an append, not a rewrite)
- **THEN** no new backup is created

#### Scenario: A long bulk operation keeps the file from before it
- **WHEN** a bulk refresh is sent as eight requests carrying the same operation id, each rewriting the file
- **THEN** `.backups/` still holds a byte-identical copy of the file as it was before the first request, alongside the five newest ordinary backups

#### Scenario: Only three pinned backups are kept
- **WHEN** a fourth operation pins its first backup while three pinned backups exist
- **THEN** the oldest pinned backup is removed, three pinned remain, and the ordinary backups are untouched

#### Scenario: Malformed operation id
- **WHEN** a bulk delete request carries an operation id with a space or over 64 characters
- **THEN** the response is `400` and neither the file nor `.backups/` changes

### Requirement: The catalogue file can be downloaded as stored
`GET /api/catalogue/file` SHALL respond with the catalogue file's exact bytes (BOM and line endings included), `Content-Type: text/csv`, and an attachment `Content-Disposition` whose filename contains the date. When no file exists it SHALL respond `404`.

#### Scenario: Download matches the file
- **WHEN** the client requests the catalogue file
- **THEN** the body is byte-identical to `movies.csv` on disk and is offered as a download

#### Scenario: No file yet
- **WHEN** the catalogue file does not exist
- **THEN** the response is `404` with a JSON error

### Requirement: A deleted movie can be restored
The server SHALL remember the rows removed by the 20 most recent deletes, in memory. `POST /api/movies/:id/restore` SHALL append the remembered rows for that id through the same serialized, duplicate-checked path as an import, respond `201` with the first restored row, and forget them. It SHALL respond `404` when no deleted row is remembered for the id, and `409` when the id is already in the catalogue again.

#### Scenario: Undo right after delete
- **WHEN** the user deletes a movie and then chooses Undo
- **THEN** the movie is back in the catalogue file and in `GET /api/movies`, with the same values as before

#### Scenario: Nothing to restore
- **WHEN** restore is requested for an id that was never deleted, or after a server restart
- **THEN** the response is `404`

#### Scenario: Already re-added
- **WHEN** the movie was imported again before Undo was chosen
- **THEN** restore responds `409` and the catalogue keeps a single row for that id

### Requirement: Delete offers Undo in the UI
After a successful delete from the movie drawer, the UI SHALL show a notice naming the movie with an **Undo** action for 10 seconds. Choosing Undo SHALL call restore and refresh the catalogue; a failed restore SHALL show the server's error text.

#### Scenario: Undo restores the row on screen
- **WHEN** the user clicks Undo within 10 seconds of a delete
- **THEN** the movie reappears in the Movies list without a page reload
