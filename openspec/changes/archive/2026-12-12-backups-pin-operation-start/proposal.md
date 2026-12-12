## Why

The server keeps only the newest 5 pre-rewrite backups, one per rewrite. Bulk refresh is sent in chunks of 50 and bulk delete in chunks of 200, each chunk a rewrite, so refreshing more than 250 selected rows (the whole catalogue is ~40 chunks) rotates away the backup of the file as it was before the action — the one state worth keeping. The bulk-delete confirmation promises "The file before the delete is kept in src/.backups/", which is true only per chunk, and names a fixed path that `MOVIES_CSV` can move (IDEAS "Catalogue safety net" P2.2, the most valuable item in that section).

## What Changes

- `POST /api/movies/refresh` and `POST /api/movies/bulk-delete` accept an optional `operation` id in the body (1–64 characters of letters, digits, `-`, `_`; anything else → `400`).
- The first backup made for a given operation id is **pinned**: written under a distinguishable name and not counted against the 5 rotating backups; the 3 newest pinned backups are kept. Later rewrites of the same operation (further chunks, retries) make ordinary rotating backups.
- The Movies page sends one fresh operation id with every chunk of one bulk refresh or bulk delete, so the file before the whole action survives however many chunks it takes.
- Requests without an `operation` (single delete, restore-free paths, older clients) behave as today.
- The bulk-delete confirmation text says the catalogue file before the delete is kept in `.backups/` beside it (no hard-coded `src/` path).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `catalogue-recovery`: "Full rewrites are preceded by a backup" — the first backup of a multi-request operation is pinned and kept apart from the newest-5 rotation (3 pinned kept).

## Impact

- `server/catalogueStore.ts` (backup naming, pruning, `tx.rewrite` option), `server/routes/catalogue.ts` and `server/routes/tmdb.ts` (parse and pass `operation`), `src/types/api.ts` (`IdsRequest.operation?`), `src/pages/Movies.tsx` (operation id per action, confirmation text).
- Server tests in `server/__tests__/recovery.test.ts` / `maintenance.test.ts`; README/CLAUDE.md backup paragraphs.
- Pinned files use a new name form; the prune still only touches names the store wrote, so user files in `.backups/` stay safe.
