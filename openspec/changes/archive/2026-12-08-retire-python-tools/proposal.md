## Why

`movie-search.py`, `backfill_posters.py` and `catalogue_io.py` (924 lines + 522 lines of tests) re-implement the server's CSV rules — header layout, BOM/EOL, formula guard, name joining, fingerprint checks, the row builder — and need parity tests to stay equal. Since 0.13.0 the web app does their jobs (search by title/actor/director/year, import with keywords, Refresh from TMDB, backups), and `import-extended-columns` lets it fill every column. The owner decided (2026-12-08) to retire them: the web app is the only catalogue writer.

## What Changes

- **BREAKING**: delete `movie-search.py`, `backfill_posters.py`, `catalogue_io.py`, `tests/python/`, `requirements.txt`, `requirements-dev.txt` and `server/__tests__/printImportRow.ts`. No `legacy/` folder; git history keeps them.
- CI: remove the Python setup, `ruff` and `python -m unittest` steps.
- Keep, unchanged, in the server: reload-if-changed, fingerprints, `CatalogueChangedError`, BOM/EOL preservation, the whole-number `.0` float format. Hand edits and Excel still change the file under the server.
- Specs: remove the 12 offline-tool requirements from `catalog-persistence`, the Python half of the formula-rule gate from `dev-quality-gates`, and the two-writer parity rule from `catalog-data-format` (its keyword behaviour stays as its own requirement).
- Docs and comments: README (tool sections, setup, project tree, tests, security notes, roadmap line), `CLAUDE.md`, `features.txt`, `CHANGELOG.md`, `BUG_BACKLOG.md` §6 rows 4, 5, 82, `IDEAS.md`, `.gitignore`, and code comments that name the Python tools.
- Lost on purpose: the language-filtered TMDB scan and saving several results from one listing. If missed, they go into the Add Movie modal as a new change.
- Lands after `import-extended-columns`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `catalog-persistence`: removes every requirement about the bundled offline tools.
- `catalog-data-format`: removes the two-writer parity requirement and the Python scenario; keeps the keyword rules as a single-writer requirement.
- `dev-quality-gates`: the formula-rule gate no longer compares against Python; the round-trip test rule stays.

## Impact

- Deleted: 3 scripts, `tests/python/` (43 tests), 2 requirements files, `server/__tests__/printImportRow.ts`, `.ruff_cache/`.
- `.github/workflows/ci.yml`: three steps removed; the job needs Node only.
- No runtime code path changes: the server and client never called the Python tools. Only comments in `server/tmdbRow.ts`, `server/catalogueStore.ts`, `server/routes/tmdb.ts`, `server/tmdb.ts`, `server/__tests__/helpers.ts`, `src/utils/csvEscape.ts`, `tests/unit/csvEscape.test.ts` and `.gitignore` change.
- Dependencies: `requests`, `python-dotenv`, `ruff` are gone; Python is no longer needed to develop or run the project.
- Users of the scripts must use the web app (Add Movie, Refresh from TMDB). The external Tk app's `movies.csv` is no longer copied into `src/`.
- Moot afterwards: the `requirements.txt` IDEAS section, `.env.example` P2.4, the Python halves of package-lock P1.2 and Batch O P1.4.
