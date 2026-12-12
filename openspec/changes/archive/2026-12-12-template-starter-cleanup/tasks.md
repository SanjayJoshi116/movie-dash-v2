## 1. Server fixtures

- [x] 1.1 Build `FIXTURES.basic` in code in `server/__tests__/helpers.ts` with today's five rows (ids 1–5) and the 30-column header; keep `TEMPLATE_PATH` only where the header test needs it, and update the file's top comment
- [x] 1.2 Run `grep -n uFEFF server/__tests__/helpers.ts` (BOM escape gotcha)

## 2. Template

- [x] 2.1 Change the five sample ids to 9000001–9000005 in `public/movies.template.csv`
- [x] 2.2 Rewrite the five `Keywords/Tags` cells as `, `-joined names
- [x] 2.3 Blank the five `Poster URL` cells (header, LF, no BOM, trailing newline unchanged)
- [x] 2.4 Grep `tests/`, `README.md` and `CLAUDE.md` for template ids, `example-poster` and the old keywords; fix any reference

## 3. e2e poster stub

- [x] 3.1 Add `context.route('https://image.tmdb.org/**', …)` with a stub PNG next to the `/api` guard in `tests/helpers.ts`, with a comment that page routes still win
- [x] 3.2 Update CLAUDE.md's `test:e2e` paragraph (the guard now also stubs TMDB images)

## 4. Tags and tracking

- [x] 4.1 Tag the new scenarios (`// spec: catalog-data-format | …`, `// spec: dev-quality-gates | …`): a unit test reading the template for keyword format, id range and no URLs; the server header test for "Editing a template row"; an e2e assertion for the poster stub
- [x] 4.2 List narrowed test commands (server tests touched, the new unit test, the e2e areas showing posters) and wait for the go-ahead
