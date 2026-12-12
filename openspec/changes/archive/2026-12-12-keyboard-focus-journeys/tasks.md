## 1. Journeys (expected to show the gaps first)

- [x] 1.1 `tests/movie-drawer.spec.ts`: keyboard journey in table view (Tab to search, type, Tab to a name link, Enter, Escape → focus on the link) and the same in grid view
- [x] 1.2 `tests/movies-filters.spec.ts`: Filters drawer by keyboard, pick a genre (`selectInDrawer`), close; three filters active → remove the middle chip (focus on the next), remove the last chip (focus on Filters), "Clear all" (focus on Filters)
- [x] 1.3 `tests/movies-mutations.spec.ts`: Add Movie by keyboard with mocked search/import; status "Imported <title>"; Escape → focus on "Add Movie"
- [x] 1.4 Run them (narrowed, with the go-ahead); each failure: next B-ID in `BUG_BACKLOG.md`

## 2. Fixes

- [x] 2.1 `ActiveFilters.tsx`: after a chip's remove or "Clear all", focus the next chip's remove button, else the previous, else call the optional `focusWhenEmpty()`
- [x] 2.2 `Movies.tsx` passes a callback focusing the Filters button (ref); `Stats.tsx` one focusing the Release Year Range minimum handle; a Stats journey test removes its last scope chip
- [x] 2.3 Any journey antd's own focus return doesn't satisfy: explicit restore to the recorded opener, with its B-ID

## 3. Records

- [x] 3.1 CLAUDE.md accessibility conventions (chip focus hand-off; drawer/dialog focus return is antd's and tested), features.txt, `IDEAS.md` Batch M P2.2 ✅ Done, CHANGELOG
- [x] 3.2 Tag this change's scenarios with `// spec: accessible-ui | <Scenario>` in the journey tests

## 4. Verify

- [x] 4.1 Narrowed runs (wait for the go-ahead): `npx eslint` on the changed files, `npm run type-check`, `npx playwright test --grep "keyboard"` (or the three files' new tests), the existing chip tests (`--grep "Filters in the address|Movies Advanced Filters"`), `npx playwright test tests/a11y.spec.ts` (chip markup unchanged)
