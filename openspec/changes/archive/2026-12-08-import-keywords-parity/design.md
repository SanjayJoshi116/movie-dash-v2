## Context

The import (moved to `server/routes/tmdb.ts` by `split-catalogue-store`) does `Promise.all([get('/movie/id'), get('/movie/id/credits')])`, validates the details with `isTitledDetails`, treats non-object credits as `{}`, and builds a `Movie` row. `appendMovieToCsv` writes by the on-disk header layout and `projectRow` serves only the stored columns, so an extra `Keywords/Tags` key is dropped automatically when the file lacks the column.

## Goals / Non-Goals

**Goals:** one TMDB request; tags parity with Python; no header migration.
**Non-Goals:** backfilling keywords for existing rows (could be a `catalogue-maintenance-ops` refresh); adding `Keywords/Tags` to the `Movie` type or the UI.

## Decisions

1. **`append_to_response=credits,keywords`** through `tmdb.get('/movie/id', { append_to_response: 'credits,keywords' })`. A TMDB `404` maps the same as before. Halving the requests also halves the exposure to the 429 retry path.
2. **Row builder extracted as a pure function** `buildImportRow(movieId, details)` returning `Movie & { 'Keywords/Tags': string }`, so a test can compare it with Python. `details.credits` and `details.keywords.keywords` are each validated as object/array and fall back to empty.
3. **Column presence stays implicit for existing files**: the row always carries `Keywords/Tags`, and append/projection already drop columns the header lacks. That honours "fill only if present" without a branch. **New files** change: the empty-file header becomes `[...CATALOGUE_COLUMNS, ...extra row keys]` (the same rule as `catalogue_io.append_row`), and `csvHeaders`/`csvLayout` are set to it.
4. **Parity test lives in Python** (`tests/python/test_catalogue_io.py`, `WriterParityTests`): it runs `server/__tests__/printImportRow.ts` with `node node_modules/tsx/dist/cli.mjs` (fixture JSON on stdin, row JSON on stdout; no `npx`, which needs a shell on Windows), then compares it with `build_row(...)`. `movie-search.py` can't be imported (it builds the Tk window and exits without a key), so the test loads only `field`/`build_row` from its source with `ast`. It skips when node or `node_modules` is missing. Alternative: duplicate the fixture in both test suites. Rejected, because the two copies drift.
   `buildImportRow` lives in its own pure module, `server/tmdbRow.ts` (no Express), so the script and `catalogue-maintenance-ops`' refresh can import it.
5. **Whole-number floats keep `.0`** (found while writing the parity test). TMDB sends `popularity` and `vote_average` as floats; Python's `str(7.0)` stores `7.0` (516 such rows in the real catalogue), but `JSON.parse` turns `7.0` into `7` and `String()` printed `7`. The builder writes `toFixed(1)` for integral values of those two fields. Not handled: tiny floats below `1e-4`, where Python switches to exponent notation earlier than JS (not seen in TMDB data).
6. **Only the credits/keywords parts are validated.** The details' own lists (`genres`, companies, countries) are passed to `joinNames` as before, so a malformed one still throws into the generic `500` (`hardening.test.ts` relies on that path).
7. **Credits-optional rule kept** (server imports without credits; Python requires all parts). This is unchanged existing behaviour, noted in the spec scenarios for keywords only.

## Risks / Trade-offs

- [`append_to_response` body bigger] → Negligible (keywords are small).
- [Stub rewrites in server tests] → Mechanical; `stubTmdb` routes key on path, so the appended response is one stub entry.
