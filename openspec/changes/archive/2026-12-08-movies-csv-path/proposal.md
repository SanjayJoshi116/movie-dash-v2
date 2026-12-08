## Why

The server always reads and writes `<working directory>/src/movies.csv`. The user's only copy of the catalogue therefore has to sit inside the repo's source folder (protected only by `.gitignore`), and there is no safe way to run the app against a copy — which a hermetic e2e server (IDEAS Batch C P1.1) needs.

## What Changes

- New optional environment variable `MOVIES_CSV`: the catalogue file's path. Unset or blank keeps today's `src/movies.csv`. A relative path is resolved against the working directory.
- Startup fails with a one-line message (exit 1, nothing listening) when `MOVIES_CSV` names a directory, or a file whose parent directory doesn't exist. A file that doesn't exist yet in an existing directory is fine: empty catalogue, created by the first import, as today.
- When `MOVIES_CSV` is set, the startup log names the resolved file.
- Backups (`.backups/` beside the file), temp files and the raw download follow the path with no extra work: they already derive from the store's `csvPath`.
- `.env.example` documents it; `.gitignore` ignores a root `data/` folder as the suggested in-repo location; README and `CLAUDE.md` updated.
- Not included: pointing Playwright at a copy (Batch C P1.1 builds on this), any UI.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `catalog-persistence`: new requirement — the catalogue file's location is configurable.
- `server-resilience`: "Startup configuration errors are reported clearly" also covers an unusable `MOVIES_CSV`.

## Impact

- `server/bootstrap.ts` (new `resolveCsvPath`), `server/server.ts` (uses it, logs it).
- Tests: `server/__tests__/bootstrap.test.ts` (or the file that tests `parsePort`), one store/recovery test that backups sit beside an arbitrary path (already true by construction).
- Config/docs: `.env.example`, `.gitignore`, README, `CLAUDE.md`, `features.txt`, `CHANGELOG.md`, `IDEAS.md`.
- No API, client, dependency or data-format change. `createApp({ csvPath })` is unchanged.
- Independent of the other Batch B changes. If it lands before `retire-python-tools`, the Python tools still use `src/movies.csv` only; the README says so until they are gone.
