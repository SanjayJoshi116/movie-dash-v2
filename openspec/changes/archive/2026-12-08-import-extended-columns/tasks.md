## 1. Row builder

- [x] 1.1 In `server/tmdbRow.ts`, add `TMDB_APPEND`, `EXTRA_COLUMNS`, the new `TmdbMovieDetails` fields (`imdb_id`, `original_title`, `overview`, `tagline`, `belongs_to_collection`, `spoken_languages`, `videos`, `release_dates`, `'watch/providers'`) and widen `ImportRow`
- [x] 1.2 Add pure helpers `crewNames(crew, jobs, limit = 3)`, `trailerUrl(videos)`, `certification(releaseDates)`, `streaming(providers)` with the rules in design decision 5 (lenient on malformed input, name lists through `joinNames`)
- [x] 1.3 Extend `buildImportRow` with the 11 TMDB-derived columns (no `Date Added`); update its doc comment
- [x] 1.4 Add `formatDateAdded(date)` (local `YYYY-MM-DD HH:mm`, zero-padded)

## 2. Routes and store

- [x] 2.1 `server/routes/tmdb.ts`: both detail fetches use `TMDB_APPEND`; the import adds `Date Added` from the injected clock before `tx.append`
- [x] 2.2 `server/app.ts`: accept `now?: () => Date` in `createApp` and pass it to the TMDB router
- [x] 2.3 `server/catalogueStore.ts`: export `NEW_FILE_COLUMNS` (30 names, real file order); use it for the new-file header in `appendRow` (then other row keys) and for `rewriteFile`'s no-header fallback; fix the comments that mention `catalogue_io.append_row`
- [x] 2.4 Confirm `mergeRefreshed` needs no change (fetched row has no `Date Added`); update its comment

## 3. Tests

- [x] 3.1 `server/__tests__/helpers.ts`: canned details gain `imdb_id`, `original_title`, `overview`, `tagline`, `belongs_to_collection`, `spoken_languages`, `videos`, `release_dates`, `watch/providers` (exported like `TMDB_CREDITS`)
- [x] 3.2 New `server/__tests__/tmdbRow.test.ts`: case tables for each helper and one per spec scenario (three-writer cap with a repeated name, trailer preference, IN→US certification, rent-only streaming, overview whitespace, comma in a name, each malformed/missing part); add the file to `server/tsconfig.test.json` if it lists files
- [x] 3.3 `persistence.test.ts`: new-file header equals `NEW_FILE_COLUMNS`; request params equal `TMDB_APPEND`; import into a 30-column file stores every extended column and a `Date Added` from a fixed clock; import into the 18-column header leaves the header unchanged
- [x] 3.4 `maintenance.test.ts`: refresh fills blank extended columns, keeps a stored `Date Added` (and leaves an empty one empty), keeps a stored `Streaming (IN)` when TMDB has none, adds no column
- [x] 3.5 `recovery.test.ts`: a restored row keeps its `Date Added`
- [x] 3.6 Unit test: `NEW_FILE_COLUMNS` has no repeats and contains every `CATALOGUE_COLUMNS` name, every `EXTRA_COLUMNS` name and `Date Added`; the template file's header equals it
- [x] 3.7 `tests/python/test_catalogue_io.py` `WriterParityTests`: assert the Python keys are a subset of the server row's and compare only those; extend the fixture comment

## 4. Data and docs

- [x] 4.1 `public/movies.template.csv`: 30-column header in `NEW_FILE_COLUMNS` order, existing rows' values moved under their columns, new cells empty
- [x] 4.2 README: column mapping table (12 rows, TMDB source and format), the "writers" wording, a note that Refresh from TMDB fills blanks in old rows
- [x] 4.3 `CLAUDE.md` (TMDB integration: request, row builder, new-file header, `Date Added`, test counts), `features.txt`, `CHANGELOG.md`
- [x] 4.4 `IDEAS.md`: mark Batch B P1.6 done; close the `Date Added` open question (local time kept)

## 5. Verify

- [x] 5.1 `npm run lint`, `npm run type-check`, `npm run type-check:server`, `npm run test:server`, `npm run test:unit`, `python -m unittest discover -s tests/python`
- [x] 5.2 `npm run test:e2e` against the new template (fresh server: `CI=1`)
- [x] 5.3 Manual, with the real key: a throwaway `*.tmp.mjs` script fetches about five stored ids and prints `buildImportRow` beside the stored values for `IMDb ID`, `Original Title`, `Collection`, `Writer`, `Music Director`, `Certification`; differences explained or fixed; script deleted (2026-12-08: 5 rows, 29/30 equal; only 2 Fast 2 Furious `Writer` differs, same three names in another order — the build keeps TMDB's current crew order; ranking Screenplay first would match that row but break 2.0's, so left as is)
- [x] 5.4 `grep -n uFEFF server/catalogueStore.ts server/__tests__/helpers.ts` still shows the escape text intact
- [x] 5.5 `openspec validate import-extended-columns --strict`
