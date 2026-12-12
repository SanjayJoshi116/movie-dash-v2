## 1. Headings

- [x] 1.1 `PageTitle`: `level={1}`; App.tsx Typography tokens: h1 at antd's level-3 size and line height
- [x] 1.2 `DashboardSection` → `level={2}`, Dashboard `CtaCard` → `level={3}`, `ChartBlock` → `level={2}`, h2/h3 tokens at antd's level-5 size (no inline font sizes)
- [ ] 1.3 Check Dashboard, Movies, Stats and Page not found in both themes: no visual change

## 2. Scan

- [x] 2.1 `tests/helpers.ts` `expectNoA11yViolations`: `page-has-heading-one` enabled by rule id in the same axe pass, reported and allow-listed like the WCAG pass
- [x] 2.2 Mutation check: with `PageTitle` back at level 3, the Dashboard scan fails naming the rule; revert

## 3. Tab titles

- [x] 3.1 `src/utils/documentTitle.ts`: `setDocumentTitle(...parts)` (non-empty parts joined by " · ", then the app name)
- [x] 3.2 `PageTitle` optional `context` prop; effect on `[title, context]`; focus behaviour unchanged
- [x] 3.3 `Movies.tsx`: context = the open catalogue movie's "Name (YYYY)" (year only when known); `Stats.tsx`: context = the active tab's label

## 4. Tests

- [x] 4.1 `tests/dashboard.spec.ts`: the `level: 4` section assertions → `level: 2`
- [x] 4.2 `tests/navigation.spec.ts` / `tests/edge-cases.spec.ts`: Stats title with data → "Overview · Statistics Dashboard · MovieDash"; the failed-first-load title unchanged
- [x] 4.3 New e2e tests: one level-1 heading per page (Dashboard, Movies, Stats, 404) and Stats chart cards at level 2; the movie-drawer title, the Stats tab title and the title after closing the drawer

## 5. Records

- [ ] 5.1 CLAUDE.md (accessibility conventions: heading levels, `PageTitle` context, the axe rule), README, CHANGELOG, features.txt, IDEAS.md Batch O P1.1/P3.1 ✅ Done
- [x] 5.2 Tag every scenario of this change's delta spec in the test that proves it (`// spec: accessible-ui | <Scenario>`)
- [x] 5.3 `BUG_BACKLOG.md` §6: no new source files expected; add rows for any file this change creates

## 6. Verify

- [x] 6.1 Narrowed runs (wait for the go-ahead): `npx eslint` on the changed files, `npm run type-check`, `npm run check:spec-tests`, `npx playwright test --project=chromium tests/a11y.spec.ts tests/dashboard.spec.ts tests/navigation.spec.ts tests/edge-cases.spec.ts tests/stats.spec.ts tests/movie-drawer.spec.ts --grep "heading|title|outline|scan"` and the a11y suite in full
