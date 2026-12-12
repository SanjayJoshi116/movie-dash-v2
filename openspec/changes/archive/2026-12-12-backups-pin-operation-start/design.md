## Context

`backupBeforeRewrite()` (`server/catalogueStore.ts`) copies the file to `.backups/<base>.<YYYYMMDD-HHmmss-SSS>.csv` and prunes names matching `BACKUP_STAMP` to the newest `BACKUPS_KEPT` (5). Rewrites come from delete, bulk delete and refresh (`tx.rewrite(rows)`), each inside the op queue; delete and refresh retry on `CatalogueChangedError` (3 attempts). `Movies.tsx` sends refresh in 50-id chunks and bulk delete in 200-id chunks through `postJson`, validated server-side by `parseIdList`.

## Goals / Non-Goals

**Goals:** the file before a whole bulk action always survives; no change for single operations; no client trust beyond an opaque id.

**Non-Goals:** daily/weekly retention; a restore-from-backup UI; persisting operation ids across restarts; pinning for single deletes.

## Decisions

- **Per-operation pin over "first backup per server start" or daily retention.** It matches the confirmation's promise exactly and keeps the pinned set small; per-start would miss a second big action in the same session, daily would miss an afternoon action after a morning one. (Open question in IDEAS resolved in favour of per-operation, as it recommends.)
- **Client-generated id** (`crypto.randomUUID()` per action, sent with every chunk). The server can't know chunk boundaries otherwise; the id is opaque and only selects naming, so a forged or reused id at worst pins one extra backup or none.
- **Name form `<base>.<stamp>.pinned.csv`.** Ordinary names stay `<base>.<stamp>.csv`, so existing backups keep rotating; a second matcher `isPinnedName` prunes pinned names to `PINNED_BACKUPS_KEPT` (3). Both sort by stamp.
- **Seen-operation memory:** a bounded in-memory list (last 50 ids) in the store; `tx.rewrite(rows, { operation })` pins when the id is new, then records it. Recorded only after the backup copy succeeds, so a failed first attempt pins on the retry. A restart forgets ids (a mid-action restart may pin twice: harmless).
- **Validation in routes**, beside `parseIdList`: optional `operation`, `/^[A-Za-z0-9_-]{1,64}$/`, else `400` with a message naming the field.

## Risks / Trade-offs

- [Pinned backups take space: 3 extra copies of the file] → the catalogue is a few MB at most; accepted.
- [Older clients without `operation`] → unchanged behaviour (ordinary backups only).
- [User assumes "pinned" means forever] → README says 3 newest pinned are kept.
