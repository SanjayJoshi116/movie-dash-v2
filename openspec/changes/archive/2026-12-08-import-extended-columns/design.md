## Context

See proposal.md for motivation. Facts checked 2026-12-08:

- `src/movies.csv`: 1989 rows, 30 columns. `buildImportRow` (`server/tmdbRow.ts`) produces 18. Appends map by header name and drop keys the file lacks; `mergeRefreshed` returns exactly the stored row's keys and never lets a blank fetched value overwrite.
- The 12 extra columns come from an external Tk app (`movie_search/movie_library.py`, `new_fields()` / `build_row()`), which makes one request with `append_to_response=credits,keywords,videos,release_dates,watch/providers`. So the single-request shape is proven against TMDB.
- Stored formats in the file: `Certification` `U (IN)` / `PG (US)` (1185 IN, 520 US); `Writer` never more than 3 names; `Trailer URL` always one YouTube watch URL; `Date Added` `2026-12-01 19:28` (21 rows).
- Both routes that fetch details (`POST /api/tmdb/import`, `POST /api/movies/refresh`) pass the literal `'credits,keywords'`.
- `tests/python` `WriterParityTests` asserts `set(server_row) == set(python_row)`, so it fails as soon as the server row gains a key.

## Goals / Non-Goals

**Goals:**
- Rows added in the app are as complete as rows the external app wrote.
- Refresh from TMDB can fill the old rows' blanks (928 taglines, 647 trailers, 428 streaming, …), which replaces any need for a backfill script.
- Still one TMDB request per movie; still no column ever added to an existing file.

**Non-Goals:**
- Showing the columns in the UI, or adding them to the `Movie` type / `CATALOGUE_COLUMNS` (those stay "the columns the UI reads").
- Migrating existing files, or rewriting stored values (legacy `N/A` handling is unchanged).
- A configurable region: `IN` is part of the column name `Streaming (IN)`.

## Decisions

**1. One shared request constant.** `TMDB_APPEND = 'credits,keywords,videos,release_dates,watch/providers'` exported from `tmdbRow.ts`, used by both routes. Alternative: a second request for the new parts. Rejected: doubles requests, and the import would need a partial-failure rule across two calls.

**2. `buildImportRow` stays pure and has no `Date Added`.** It returns the 29 TMDB-derived columns. The import route adds `Date Added` from an injectable clock (`createApp({ now?: () => Date })`, default `() => new Date()`), formatted by a small pure `formatDateAdded(date)`. Refresh calls `buildImportRow` only, so its fetched row has no `Date Added` key and `mergeRefreshed` keeps the stored value with no extra rule. Restore re-appends the remembered row, so it keeps its value too. Alternative: a "never overwrite" list inside `mergeRefreshed`. Rejected: more code for the same result, and a time inside the builder would make it impure.

**3. `Date Added` is local time, `YYYY-MM-DD HH:mm`.** Same as the 21 stored values, so the column stays one format and sorts as text. Alternative: UTC / ISO for new rows. Rejected: two formats in one column, and this is a single-user local app. (This was the open question in IDEAS.md; flagged in the proposal summary for the owner.)

**4. The new parts are read leniently.** `credits`, `keywords`, `videos`, `release_dates`, `watch/providers` and the new details fields (`spoken_languages`, `belongs_to_collection`) are each read through `isObject`/`list()`; anything malformed gives an empty column. The existing strictness for `genres`/companies/countries (a malformed list throws → generic `500`, B216) is not changed.

**5. Rules copied from the external app, with two deliberate differences.**
- Same: writing/music job sets, de-duplicate then first 3, trailer ordering (stable sort on `type !== 'Trailer'`, then `!official`), certification `IN` then `US`, streaming `flatrate` → `free` → `ads`, overview whitespace collapse, `english_name || name`.
- Different: every name list goes through `joinNames` (comma → space, blanks dropped), and values are formula-guarded by the store as usual. The external app does neither; the catalogue format requires both.
- Missing values are `''`, never `N/A`.

Each rule is its own small pure function in `tmdbRow.ts` (`crewNames`, `trailerUrl`, `certification`, `streaming`), unit-tested with a case table.

**6. New-file header is a server constant.** `NEW_FILE_COLUMNS` (the 30 names in the real file's order) exported from `catalogueStore.ts`; `appendRow`'s new-file header is that list followed by any other row keys, and `rewriteFile`'s no-header fallback uses it too. `CATALOGUE_COLUMNS` (`src/types/movie.ts`) is untouched. A unit test checks `NEW_FILE_COLUMNS` contains every `CATALOGUE_COLUMNS` name and every key the import writes, with no repeats. Alternative: grow `CATALOGUE_COLUMNS`. Rejected: it drives `normalizeMovie`, the export header and the `Movie` type, i.e. the UI.

**7. Types.** `ImportRow = Movie & Record<(typeof EXTRA_COLUMNS)[number], string>` where `EXTRA_COLUMNS` lists `Keywords/Tags` + the 11 TMDB-derived names; `KEYWORDS_COLUMN` stays exported.

**8. Python parity test compares shared columns.** `WriterParityTests` checks that the Python row's keys are a subset of the server row's and compares only those. `catalogue_io.new_file_columns` is left alone (the scripts are deleted by `retire-python-tools`).

## Risks / Trade-offs

- [TMDB data differs from what the external app stored (providers change, new videos)] → Verify by formula, not by equality with every stored row: a throwaway script compares a handful of stored rows for the stable columns (`IMDb ID`, `Original Title`, `Collection`, `Writer`, `Music Director`, `Certification`).
- [A refresh can't clear a value that is now really blank (e.g. no longer streaming)] → Accepted; it is the existing "blank never overwrites" rule, which protects against partial TMDB responses.
- [Larger TMDB responses] → Still one request within the 15 s deadline; Refresh stays 4 at a time.
- [Changing the template header breaks a test that pins it] → Server tests read the template through `helpers.ts`; run all four suites. E2E is dataset-agnostic and `normalizeMovie` keeps extra keys.
- [Between this change and `retire-python-tools`, a file created by `movie-search.py` has the old 18-column header] → Accepted for the short interim; documented in the README note that the web app is the writer to use.
- [Local time has no zone] → Accepted (decision 3).

## Migration Plan

No data migration. Old rows gain values only when the user runs Refresh from TMDB on them (50 per request, the UI already chunks). Rollback is a plain revert: extra values already stored stay valid.
