## Why

TMDB data goes stale: vote averages, vote counts, popularity and box-office revenue keep changing after a movie is added, and posters get replaced. Today the only fix is delete + re-import, one movie at a time. Cleaning up many rows is just as slow: each delete is a separate full-file rewrite.

## What Changes

- **Refresh from TMDB:** `POST /api/movies/refresh` with `{ ids }` (1–50) re-fetches each movie's details (`append_to_response=credits,keywords`, the import's row builder) and overwrites the TMDB-derived columns in place, keeping row order, `Movie ID` and any column the builder doesn't produce. A TMDB value that comes back empty never blanks an existing cell. All updated rows are written in **one** rewrite. The response lists per-id `refreshed | not_found | failed`.
- **Bulk delete:** `POST /api/movies/bulk-delete` with `{ ids }` (1–200) removes every row for those ids in one rewrite, responding with `{ deleted, missing }`. If `catalogue-safety-net` has landed, the rewrite is backed up and the removed rows join its trash like single deletes.
- **UI:** row selection (checkboxes) in the Movies table view, with toolbar actions "Refresh from TMDB (n)" and "Delete (n)" (Popconfirm); a "Refresh from TMDB" button in the movie drawer.
- Not included: bulk import from Add Movie (dropped 2026-12-08 on review: movies are added one at a time, and the single import already works). Also not included: a `Last Synced` column or a background "refresh oldest N" job. Both need a catalogue-format change (and the Python tools' column copy), so they're left for a later change if wanted.

## Capabilities

### New Capabilities
- `catalogue-maintenance`: refreshing rows from TMDB, and deleting many movies in one operation.

### Modified Capabilities
(none — existing single delete/import requirements are unchanged)

## Impact

- Server: two new routes; a store helper for a multi-row rewrite; reuse of `buildImportRow` (from `import-keywords-parity`; this change extracts it if that hasn't landed).
- Client: `MovieTable.tsx` (rowSelection keyed by `Movie ID`, cleared after an action or a filter change), the Movies toolbar, `MovieDrawer.tsx`.
- TMDB usage: refresh is bounded at 4 concurrent requests per batch; the existing retry/deadline rules apply per request.
- Depends on `split-catalogue-store`; integrates with `catalogue-safety-net` (backup before the rewrite, trash).
