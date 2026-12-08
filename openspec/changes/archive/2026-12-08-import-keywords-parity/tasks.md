## 1. Server import

- [x] 1.1 Extract `buildImportRow(movieId, details)` (pure, exported) from the import route; read credits from `details.credits` and keywords from `details.keywords.keywords`, each validated with an empty fallback
- [x] 1.2 Replace the two TMDB calls with one `get('/movie/id', { append_to_response: 'credits,keywords' })`; keep the `404`/`502`/title validation behaviour
- [x] 1.3 Change the empty-file header in the store's append to `CATALOGUE_COLUMNS` + the row's extra keys (and set `csvHeaders`/`csvLayout` to it)
- [x] 1.4 Add `'Keywords/Tags': joinNames(keywords)` to the built row; rely on `projectRow`/append layout to drop it when the header lacks the column

## 2. Tests

- [x] 2.1 Update server test stubs to the single appended response; change `persistence.test.ts` keyword assertion to the joined list
- [x] 2.2 Add server tests: new file header ends with `Keywords/Tags` and holds the keywords; header without `Keywords/Tags` stays unchanged; missing keywords part imports with empty cell; malformed credits still import
- [x] 2.3 Add a Python parity test comparing `build_row` with `buildImportRow` (via `npx tsx`) on one shared fixture

## 3. Docs

- [x] 3.1 Update CLAUDE.md TMDB integration paragraph (one request, keywords filled when the column exists) and README mapping table if it lists `Keywords/Tags`
- [x] 3.2 Run lint and tests (when the user allows test runs)
