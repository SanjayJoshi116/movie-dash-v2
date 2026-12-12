## MODIFIED Requirements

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
