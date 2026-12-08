## Why

The real catalogue has 30 columns, but the in-app import builds only 18. The other 12 (`IMDb ID`, `Original Title`, `Overview`, `Tagline`, `Collection`, `Spoken Languages`, `Writer`, `Music Director`, `Trailer URL`, `Certification`, `Streaming (IN)`, `Date Added`) were filled by an external Tk app, so every movie added in the web app leaves them blank, and Refresh from TMDB cannot fill them because the fetched row has no such keys. The owner decided (2026-12-08) that the web app becomes the only writer, so it must fill every column the file has before the Python tools are retired (`retire-python-tools`).

## What Changes

- Import and Refresh from TMDB ask for `videos`, `release_dates` and `watch/providers` in the same single TMDB request that already carries `credits` and `keywords`.
- The import row gains 11 TMDB-derived columns, built with the external app's rules (see design), plus `Date Added` (the import time, local, `YYYY-MM-DD HH:mm`).
- Refresh from TMDB fills and updates the 11 TMDB-derived columns for stored rows. It never changes `Date Added`.
- A missing or malformed part of the TMDB response leaves only its own columns blank; the import still succeeds.
- A brand-new catalogue file gets all 30 columns in the real catalogue's order (today: the 17 UI columns + `Keywords/Tags`). `public/movies.template.csv` gets the same header.
- No format change for existing files: appends still map by header name, so a file without these columns stores none of them and never gains a column.
- The Python parity test compares only the columns both writers produce (it asserts equal key sets today), until `retire-python-tools` deletes it.
- Not included: showing any of the new columns in the UI (Batch H P1.1).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `catalog-data-format`: new requirements for the extended columns' values, `Date Added`, and the header of a newly created file; "All writers store the same values" no longer defines the new-file header.
- `catalogue-maintenance`: Refresh from TMDB also fills the extended columns and never changes `Date Added`.

## Impact

- `server/tmdbRow.ts` (`buildImportRow`, `TmdbMovieDetails`, `ImportRow`, new pure helpers), `server/routes/tmdb.ts` (shared `append_to_response` value, `Date Added` on import), `server/catalogueStore.ts` (new-file header), `server/app.ts` (injectable clock).
- Tests: `server/__tests__/helpers.ts` (canned details), `persistence.test.ts` (new-file header, request params), `maintenance.test.ts`, a new `tmdbRow` test file; `tests/python/test_catalogue_io.py` `WriterParityTests`.
- Data: `public/movies.template.csv` header (30 columns). The user's `src/movies.csv` is not migrated; its header already has all 30.
- Docs: README column mapping table, `CLAUDE.md`, `features.txt`, `CHANGELOG.md`, `IDEAS.md` (P1.6 done).
- TMDB: same number of requests; each response is larger (videos, release dates, providers).
- No new dependency, no API shape change, no UI change.
