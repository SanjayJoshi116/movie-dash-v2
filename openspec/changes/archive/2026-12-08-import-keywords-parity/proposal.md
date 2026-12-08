## Why

The two catalogue writers store different data for the same movie. `movie-search.py` fills `Keywords/Tags` from TMDB (`join_names(keywords)`), but the in-app import leaves it blank (`server/app.ts`, asserted by `persistence.test.ts`). So a row's tags depend on which tool added it. The server also makes two TMDB requests per import (details + credits), while the Python save makes one with `append_to_response`.

## What Changes

- The import fetches `/movie/{id}?append_to_response=credits,keywords` in **one** request instead of two.
- The import fills `Keywords/Tags` with every keyword name joined by `, ` (the same `joinNames` rule as the other multi-valued fields), **only when the file's header has that column**. Append still never adds columns to an existing file (user decision).
- A **new** file's header becomes `CATALOGUE_COLUMNS` followed by the row's extra keys (so `Keywords/Tags` comes last), matching `catalogue_io.append_row` and the `catalog-persistence` rule for offline tools. Today the server writes `CATALOGUE_COLUMNS` only.
- Missing or malformed `credits`/`keywords` parts still import (director/cast/keywords left empty), as credits do today. A missing title is still `502`, and a TMDB `404` is still `404`.
- A cross-language parity check: a test feeds the same TMDB fixture to the server's row builder and to `movie-search.py`'s `build_row`, and asserts the rows are equal for every shared column.

## Capabilities

### New Capabilities
(none)

### Modified Capabilities
- `catalog-data-format`: adds a requirement that every writer stores the same values (including `Keywords/Tags`) for the same TMDB movie.

## Impact

- Server: TMDB import route (row builder, one request). `persistence.test.ts:358` changes from `''` to the keyword list.
- Tests: `server/__tests__` stub routes switch from `/movie/:id` + `/movie/:id/credits` to one appended response; a Python test compares the rows.
- No client change: `normalizeMovie` already keeps extra columns.
- Depends on `split-catalogue-store` (the import code moves to `server/routes/tmdb.ts`).
