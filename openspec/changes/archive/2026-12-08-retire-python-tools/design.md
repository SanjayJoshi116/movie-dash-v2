## Context

See proposal.md for motivation. Checked 2026-12-08:

- Nothing in `server/` or `src/` runs or imports the Python tools. The only code link is the other way: `tests/python` runs `server/__tests__/printImportRow.ts` and reads `src/types/movie.ts` and `src/utils/csvEscape.ts` as text.
- Files that mention the tools (grep for `movie-search|backfill_posters|catalogue_io|requirements|ruff|python`): `ci.yml`, `.gitignore`, `README.md`, `CLAUDE.md`, `features.txt`, `CHANGELOG.md`, `BUG_BACKLOG.md`, `IDEAS.md`, `docs/audit-findings-2026-10-08.md`, `openspec/specs/catalog-data-format`, and comments in `server/catalogueStore.ts`, `server/routes/tmdb.ts`, `server/tmdb.ts`, `server/tmdbRow.ts`, `server/__tests__/helpers.ts`, `src/utils/csvEscape.ts`, `tests/unit/csvEscape.test.ts`.
- `catalog-persistence` has 12 requirements about the tools; they don't use the script names, so they are found by "Offline tools" / "Search tool" / "Backfill" in the title.
- What the tools did that the app now does: add a movie (Add Movie), fill posters and other blanks (Refresh from TMDB, 50 ids per request, one rewrite with a backup).

## Goals / Non-Goals

**Goals:**
- One implementation of every CSV rule.
- A checkout that needs only Node; a CI job with no Python.
- Specs, docs and comments that no longer describe tools that don't exist.

**Non-Goals:**
- Any change to server or client behaviour.
- Porting the language-filtered scan, multi-select save, or the external Tk app's browse lists.
- Rewriting history documents: `CHANGELOG.md` past entries, `docs/audit-findings-2026-10-08.md`, archived OpenSpec changes and fixed `BUG_BACKLOG.md` items stay as written.

## Decisions

**1. Delete outright.** Owner decision; git history is the archive. Alternative: a `legacy/` folder. Rejected: unmaintained code that still looks supported, and it would keep the lint/test question open.

**2. Server concurrency guards stay.** Reload-if-changed, fingerprints, `CatalogueChangedError` retries and BOM/EOL preservation protect against hand edits and Excel, not only against the Python tools. Comments that give `movie-search.py` as the example are reworded to "a hand edit or another program".

**3. The `.0` float format stays.** `float()` in `tmdbRow.ts` writes `7.0` because 500+ stored rows have that form; the reason is now the stored data, not parity with Python. Comment updated, behaviour and tests unchanged.

**4. Spec deltas remove by requirement name.** `catalog-persistence`: 12 REMOVED. `catalog-data-format`: the parity requirement is REMOVED and its keyword rules re-added under a single-writer name, so this delta doesn't depend on how `import-extended-columns` reworded the parity requirement; "Multi-valued fields…" loses its Python scenario. `dev-quality-gates`: the Python comparison is replaced by a requirement that keeps the round-trip rule (already covered by `tests/unit/csvEscape.test.ts`; `csvEscape.ts` is the single definition both sides import).

**5. `BUG_BACKLOG.md` §6 rows 4, 5 and 82 are marked "retired <date>", not deleted**, so later row numbers and the cross-references in `IDEAS.md` keep working. Test-count lines (Python 43) are removed from README/CLAUDE.md/features.txt.

**6. `.gitignore` keeps nothing Python-specific** (`__pycache__/`, `*.pyc`, `.ruff_cache/`, `.venv/`, `venv/` removed) and the temp-file comment names only the server. The local `.ruff_cache/` and `tests/python/__pycache__/` folders are deleted from the working tree.

**7. `.env.example`'s `TMDB_API_KEY` is unchanged.** It was shared with the scripts; the server still reads it.

## Risks / Trade-offs

- [The owner later wants a bulk or language-filtered add] → Propose it for the Add Movie modal; the scripts are in git history (tag 0.13.0) meanwhile.
- [A stale mention survives in docs or comments] → A final `grep -rniE "movie-search|backfill_posters|catalogue_io|requirements\.txt|ruff|tests/python|printImportRow"` over the repo (excluding `node_modules`, archives, changelog history and the audit doc) must return nothing.
- [Lands before `import-extended-columns`] → Then new rows would stay 18 columns with no tool able to fill the rest. Order is a task precondition.
- [The external Tk app keeps writing its own file] → Out of repo; that file is no longer copied into `src/` (a copy would overwrite the web app's adds and deletes). Stated in the README.
- [A removed spec requirement was also protecting server behaviour] → Each REMOVED entry names the server requirement that still covers the behaviour; server tests are untouched and must still pass.

## Migration Plan

1. Confirm `import-extended-columns` is archived.
2. Delete files, edit CI, docs, comments, `.gitignore`.
3. Run lint, type-checks, server/unit/e2e suites.
4. Rollback: `git revert`; nothing in user data changes.
