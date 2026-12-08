## REMOVED Requirements

### Requirement: Offline maintenance tools never truncate the catalogue
**Reason**: The bundled Python scripts are deleted; the web app is the only catalogue writer.
**Migration**: None. The server's own rewrites stay atomic ("Mutations are serialized and atomic") and retry brief locks ("Transient file locks do not fail mutations").

### Requirement: Offline tools handle the catalogue file like the server does
**Reason**: The bundled Python scripts are deleted.
**Migration**: None. The server keeps a file's byte-order mark and line endings ("Common hand-edited file shapes are tolerated").

### Requirement: Offline tools keep concurrent changes
**Reason**: The bundled Python scripts are deleted.
**Migration**: None. The server still keeps external edits ("External edits to the catalogue file are preserved", "Deletes do not overwrite concurrent external writes").

### Requirement: Offline tools never store a partial movie
**Reason**: The search tool is deleted.
**Migration**: Add movies with the Add Movie dialog, which stores a movie only from one complete TMDB details response.

### Requirement: Offline tools leave the file alone when there is nothing to change
**Reason**: The poster backfill is deleted.
**Migration**: Use Refresh from TMDB, which makes no rewrite when nothing was refreshed.

### Requirement: Search tool paging is predictable
**Reason**: The search tool is deleted.
**Migration**: Use the Add Movie dialog's search.

### Requirement: Offline tools read file headers like the server does
**Reason**: The bundled Python scripts are deleted.
**Migration**: None. The server's header rules are in "Common hand-edited file shapes are tolerated" and "Ambiguous file headers never cause data loss".

### Requirement: Search tool stores values from the details it fetched
**Reason**: The search tool is deleted.
**Migration**: Use the Add Movie dialog; its row is built from the fetched details only.

### Requirement: Backfill keeps found posters when it stops early
**Reason**: The poster backfill is deleted.
**Migration**: Use Refresh from TMDB on the rows with a missing poster; it fills `Poster URL` in one rewrite, after a backup.

### Requirement: Search tool re-checks for duplicates just before appending
**Reason**: The search tool is deleted.
**Migration**: None. The import's duplicate rule is "Duplicate imports are rejected".

### Requirement: Search tool stays responsive while fetching
**Reason**: The search tool is deleted.
**Migration**: Use the Add Movie dialog.

### Requirement: Every offline write escapes formulas and uses the server's column order
**Reason**: The bundled Python scripts are deleted.
**Migration**: None. The server's escaping is "Stored values round-trip faithfully and safely"; the header of a new file is defined in `catalog-data-format`.
