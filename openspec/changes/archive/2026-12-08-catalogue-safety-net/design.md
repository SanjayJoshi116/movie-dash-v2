## Context

After `split-catalogue-store`, every full rewrite goes through the store's `rewrite()` inside a queued op, and deletes are the only rewrite today (`catalogue-maintenance-ops` adds more). See proposal.md for motivation.

## Goals / Non-Goals

**Goals:** cheap, local, automatic recovery; no new dependency.
**Non-Goals:** versioned history or diff/merge UI; restoring after a restart (backups cover that); backing up appends; an audit log; duplicate-id handling.

## Decisions

1. **Backup inside `rewrite()`, before the temp-file write**, via `fs.promises.copyFile(csvPath, .backups/movies.<YYYYMMDD-HHmmss-SSS>.csv)`. Pruning keeps the 5 newest names in sort order. It sits inside rewrite so every future rewrite caller is covered without remembering to do it. A missing file (first-ever write) skips the backup. `copyFile` is exposed through `fsHooks` so tests can make it fail.
   Alternative: hard link (cheaper). Rejected: it's unreliable across filesystems, and the rename replaces the link target anyway.
2. **Trash = bounded in-memory array** of `{ id, row, deletedAt }` (user's choice: last 20, lost on restart). Restore removes the entry and runs a queued `append` with the import's duplicate check (`409` if the id is present again). No new on-disk state.
3. **Download route streams `fs.createReadStream(csvPath)`** with no reload (it serves raw bytes, not memory). It is mounted *outside* the readiness middleware, with its own `ENOENT → 404`: a `loadError` must not block it, because the user needs the file most when it's unreadable.
4. **UI undo** uses antd `notification` with a button, from `MovieDrawer` (Movies route + the lazy drawer chunk on the Dashboard, so it stays off the landing bundle; `check:bundle` verifies). The delete handler passes the removed row's name.

## Risks / Trade-offs

- [Backups hold full copies of personal data in another folder] → Same directory tree and same gitignore treatment as `movies.csv`, plus a note in the README.
- [Disk use: 5 × file size] → The catalogue is small (hundreds of KB); 5 copies is negligible.
- [Undo after a concurrent external edit] → Restore goes through `reloadIfChanged` and the duplicate check like any append.
- [Download while loadError] → Intentionally allowed (Decision 3).

## Migration Plan

The new folder appears on first rewrite. Rollback leaves a harmless `.backups/` folder behind.
