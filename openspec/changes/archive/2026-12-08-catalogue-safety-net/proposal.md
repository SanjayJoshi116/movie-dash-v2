## Why

`src/movies.csv` is the user's only copy of the catalogue (gitignored, never committed), and an in-app delete rewrites the whole file from parsed memory. That rewrite is lossy by design: blank header columns and stray cells are dropped, legacy `N/A` becomes empty, `Language` is lower-cased. A delete can't be undone, and there is no in-app way to take a real copy of the file.

## What Changes

- **Backups:** before every full rewrite of the catalogue file, the server copies the current file into a `.backups/` folder next to it and keeps the newest 5 (`movies.<timestamp>.csv`). If the backup fails, the rewrite fails: no backup, no rewrite.
- **Download:** `GET /api/catalogue/file` streams the catalogue file byte-for-byte as an attachment, so the UI can offer "Download catalogue file" (a real backup, unlike the filtered Export CSV).
- **Undo delete:** the server keeps the last 20 deleted rows in memory. `POST /api/movies/:id/restore` re-appends a trashed row through the normal queued append (duplicate-checked) and returns `201`. The drawer's delete success shows a notice with **Undo** for 10 s.
- `.gitignore`: `src/.backups/`.
- Not included (dropped 2026-12-08 on review): duplicate/missing `Movie ID` reporting and delete-all-matches (the real catalogue has neither; the loader and Python writers already refuse duplicates on append), and a JSON audit log of mutations (backups and undo cover recovery; nothing reads the log).

## Capabilities

### New Capabilities
- `catalogue-recovery`: backups before rewrites, raw file download, undo for delete.

### Modified Capabilities
(none)

## Impact

- Server: catalogue store (backup before rewrite, trash), catalogue routes (restore, file download).
- Client: `MovieDrawer.tsx` (undo notice), Movies toolbar ("Download catalogue file").
- Files on disk: new `src/.backups/` folder.
- Depends on `split-catalogue-store` (lands after it).
