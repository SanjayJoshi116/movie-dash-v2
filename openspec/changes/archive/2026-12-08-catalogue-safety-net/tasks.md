## 1. Backups

- [x] 1.1 Add `copyFile` (and `readdir`/`unlink` for pruning) to `FsHooks`, defaulting to `fs.promises`
- [x] 1.2 In the store's `rewrite()`, copy the current file to `.backups/movies.<timestamp>.csv` before writing the temp file; skip when the file is missing; propagate failures
- [x] 1.3 Prune `.backups/` to the newest 5 after a successful backup
- [x] 1.4 Add `src/.backups/` to `.gitignore`

## 2. Trash and restore

- [x] 2.1 Keep a bounded (20) in-memory trash of `{ id, row, deletedAt }` filled by delete
- [x] 2.2 Add `POST /api/movies/:id/restore`: queued `reloadIfChanged` → `409` if the id exists → append the row → `201` with it; `404` when not in trash
- [x] 2.3 Add the client undo notice in `MovieDrawer.tsx` (antd `notification`, 10 s, Undo → restore → `refetch()`; error via `serverErrorMessage`)

## 3. Download

- [x] 3.1 Add `GET /api/catalogue/file` (stream, `text/csv`, dated attachment filename, `404` on ENOENT), reachable while `loadError` is set
- [x] 3.2 Add a "Download catalogue file" action in the Movies toolbar (`<Button href download>`)

## 4. Tests and docs

- [x] 4.1 Server tests: backup created/pruned/failure blocks rewrite (via `fsHooks.copyFile`), append makes no backup, restore 201/404/409, download bytes incl. BOM/CRLF, download works while `loadError` is set
- [x] 4.2 E2E: undo after a mocked delete calls the mocked restore and the row returns (mock via `page.route`)
- [x] 4.3 Run `check:bundle` to confirm the landing route didn't grow
- [x] 4.4 Update CLAUDE.md (Architecture: backups, trash, new routes) and README (where backups live)
- [x] 4.5 Run lint and tests (when the user allows test runs)
