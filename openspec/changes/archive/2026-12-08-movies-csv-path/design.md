## Context

See proposal.md for motivation. Checked 2026-12-08:

- The path is built in exactly one place: `server/server.ts`, `csvPath: path.join(process.cwd(), 'src', 'movies.csv')`. `createApp`/`createCatalogueStore` already take any `csvPath` (every server test uses a temp dir).
- Backups (`.backups/<base>.<stamp>.csv`), rewrite temp files (`${csvPath}.<pid>.<ts>.tmp`) and `GET /api/catalogue/file` (`store.filePath`) derive from `csvPath`.
- The client never knows the path. E2E reads the catalogue through the API.
- `server/bootstrap.ts` holds the other env parsers (`parsePort`, `parseTrustProxy`, …) and `ConfigError`, which `main()` prints as one line before `exit(1)`.
- `.gitignore` covers only `src/movies.csv`, `src/movies.csv*.tmp` and `src/.backups/`.
- The Python tools hard-code `src/movies.csv` beside the script (`catalogue_io.CSV_PATH`).

## Goals / Non-Goals

**Goals:**
- One optional variable; zero behaviour change when it is unset.
- A wrong path fails at startup with a clear message, not later as a `500` on the first import.

**Non-Goals:**
- Changing the Playwright setup to use a copy (Batch C P1.1).
- Teaching the Python tools the variable (they are being retired).
- Moving the default location, or migrating the user's file.
- A CLI flag; the server's other settings are all environment variables.

## Decisions

**1. `resolveCsvPath(raw, cwd, statSync = fs.statSync)` in `bootstrap.ts`.** Trim; blank → `path.join(cwd, 'src', 'movies.csv')`; else `path.resolve(cwd, raw)`. Then, only for a set value: `stat` the path — a directory → `ConfigError`; `ENOENT` → `stat` the parent, missing or not a directory → `ConfigError`; any other stat error is ignored (the store's load reports it through the existing `loadError` path). Injectable `statSync` keeps it unit-testable like the other helpers. Alternative: validate inside `createApp`. Rejected: tests pass arbitrary paths and the app factory has no startup-error channel.

**2. Missing file is allowed, missing folder is not.** A missing default file already means "empty catalogue" (fresh checkout), so a missing configured file means the same. A missing folder is almost always a typo, and today it would surface only as `500 "Failed to save movie"` on the first import. Alternative: create the folder. Rejected: silently creating directories from a mistyped path.

**3. The default path is not validated.** `src/` always exists in a checkout; keeping the unset case byte-for-byte as today avoids any new failure mode.

**4. Log only when set.** `Catalogue file: <resolved path>` on stdout after the listen line. The default stays quiet (no log noise in dev, no change to existing output).

**5. `/data/` in `.gitignore`.** `MOVIES_CSV=data/movies.csv` is the documented in-repo option; ignoring the folder means the file, its `.backups/` and temp files can't be committed by accident. A path outside the repo needs nothing.

**6. No extension check.** Any file name works; the store only cares about content.

## Risks / Trade-offs

- [A relative path depends on the working directory] → Same rule as `.env`, `dist/` and the default CSV (all `process.cwd()`); documented in `.env.example`.
- [User sets an in-repo path outside `data/` and commits the catalogue] → `.env.example` says to use `data/` or a path outside the repo.
- [Lands before `retire-python-tools`: the Python tools ignore the variable and write `src/movies.csv`] → README note; no code. Recommended order is after the retirement.
- [Dev e2e inherits `MOVIES_CSV` from the shell or `.env`] → Unchanged risk class: e2e is read-only against whatever the server serves (write guard in `tests/helpers.ts`).
- [Windows path with backslashes in `.env`] → `process.loadEnvFile` reads the value literally and `path.resolve` accepts both separators; the unit test includes a `C:\…` case, run only on win32.

## Migration Plan

None needed. To move an existing catalogue: stop the server, move `src/movies.csv` (and `src/.backups/` if wanted), set `MOVIES_CSV`, start. Rollback: unset the variable.
