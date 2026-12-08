## 1. Precondition

- [x] 1.1 Confirm `import-extended-columns` is archived (`openspec list`, and `openspec/specs/catalog-data-format/spec.md` has "A new catalogue file has the full column set")

## 2. Delete

- [x] 2.1 Delete `movie-search.py`, `backfill_posters.py`, `catalogue_io.py`
- [x] 2.2 Delete `tests/python/` (with its `__pycache__/`) and the local `.ruff_cache/`
- [x] 2.3 Delete `requirements.txt` and `requirements-dev.txt`
- [x] 2.4 Delete `server/__tests__/printImportRow.ts`; remove it from `server/tsconfig.test.json` if it is listed

## 3. CI and config

- [x] 3.1 `.github/workflows/ci.yml`: remove the `setup-python`, "Lint Python scripts (ruff)" and "Python unit tests" steps
- [x] 3.2 `.gitignore`: remove the Python block; reword the temp-file comment to name only the server
- [x] 3.3 Check `eslint.config.mjs`, `package.json` scripts and `tsconfig*.json` for Python or `printImportRow` references and remove any

## 4. Code comments (no behaviour change)

- [x] 4.1 `server/tmdbRow.ts`: `KEYWORDS_COLUMN`, `float()` and `buildImportRow` comments (the `.0` reason is the stored rows)
- [x] 4.2 `server/catalogueStore.ts`, `server/routes/tmdb.ts`, `server/tmdb.ts`, `server/__tests__/helpers.ts`: reword mentions of the Python tools ("a hand edit or another program")
- [x] 4.3 `src/utils/csvEscape.ts`, `tests/unit/csvEscape.test.ts`: drop the "same as `movie-search.py`/`catalogue_io.py`" notes
- [x] 4.4 Run `grep -n uFEFF server/catalogueStore.ts server/__tests__/helpers.ts` to confirm the BOM escape text survived the edits

## 5. Docs

- [x] 5.1 README: remove the `movie-search.py` and `backfill_posters.py` sections, the "Running the Python tools while the server is up" paragraph, `pip install` steps, the Python tests section, the project-tree lines, the Python security notes and the roadmap line; say the web app is the only writer, that Refresh from TMDB fills missing posters and other blanks, and that an external copy of `movies.csv` must not be copied over `src/movies.csv`
- [x] 5.2 `CLAUDE.md`: Stack (drop Python tests), Data (`movie-search.py`, `backfill_posters.py`, the `catalogue_io.py` block), CI line, TMDB integration parity notes, the canonical-format "three writers" wording, the `openspec/` paragraph
- [x] 5.3 `features.txt`: remove the tool lines and Python lint/test lines; reword the "same values as movie-search.py" lines
- [x] 5.4 `CHANGELOG.md`: new entry (removed tools, CI steps, specs)
- [x] 5.5 `BUG_BACKLOG.md` §6: mark rows 4, 5, 82 retired with the date; fix the Batch B line in the Batches table
- [x] 5.6 `IDEAS.md`: mark Batch B P1.5 done; mark the `requirements.txt` section, `.env.example` P2.4 and the Python halves of package-lock P1.2 and Batch O P1.4 as moot

## 6. Verify

- [x] 6.1 `npm run lint`, `npm run type-check`, `npm run type-check:server`, `npm run build`
- [x] 6.2 `npm run test:server`, `npm run test:unit`, `npm run test:e2e`
- [x] 6.3 `grep -rniE "movie-search|backfill_posters|catalogue_io|requirements(-dev)?\.txt|ruff|tests/python|printImportRow"` (excluding `node_modules`, `.git`, `openspec/changes/archive`, `docs/audit-findings-2026-10-08.md`, past `CHANGELOG.md` entries and fixed `BUG_BACKLOG.md` items) returns nothing unexpected
- [x] 6.4 `openspec validate retire-python-tools --strict`
