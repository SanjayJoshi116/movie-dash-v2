## 1. Rules and table helpers

- [x] 1.1 `src/utils/statsHelpers.ts`: `Coverage` type + `coverage(movies, isKnown, what, note?)` (null when nothing is left out), `MIN_CATEGORY_FILMS` (5), `MIN_QUALIFYING_CATEGORIES` (3), `qualifyingCategories(avgs)` → `{ avgs, minimumApplied, dropped }` (design 2, 4)
- [x] 1.2 `src/components/Charts/chartTable.ts`: `ChartExtra` type; `tableFromChartData(data, format, extras?)` appends one column per extra (raw values for the CSV, formatted for display)
- [x] 1.3 Unit tests: `tests/unit/statsHelpers*` (or a new `tests/unit/statsRules.test.ts`): coverage null/non-null and text, minimum applied / dropped at 2 vs 3 qualifying categories; `tests/unit/chartTable.test.ts`: extras columns, `null` extra → "—", CSV keeps raw numbers

## 2. Figure modules

- [x] 2.1 `src/utils/peopleFigures.ts`: top actors, top directors, company counts, highest-rated directors and actors (rating pool, 2+ films, top 15, counts, coverage `rated, with 50+ votes` / `rated`)
- [x] 2.2 `src/utils/ratingsFigures.ts`: vote distribution (coverage), genre averages (`qualifyingCategories`, counts, note), language averages (qualifying, then top 8 by count), year averages (continuous, `null` gaps, counts), scatter points (name, x, y, coverage)
- [x] 2.3 `src/utils/runtimeFigures.ts`: top 50 longest, vote by runtime bucket (counts), runtime by decade (counts), country and genre counts (unchanged rules), coverage per design table
- [x] 2.4 `src/utils/boxOfficeFigures.ts`: top gross, top budget, top profit, top ROI (≥ $100K budget), genre revenue averages (`qualifyingCategories`, counts), coverage per design table
- [x] 2.5 `tests/unit/peopleFigures.test.ts`, `ratingsFigures.test.ts`, `runtimeFigures.test.ts`, `boxOfficeFigures.test.ts` (rows via `movie()` from `tests/unit/fixtures.ts`): 1-vote 10.0 director dropped when the cutoff applies and kept when it doesn't; unrated films skipped (no 0 averages); Western-style small genre dropped with the note, small catalogue keeps all; few-vote language averaged over all rated films; year gaps are `null`; counts equal the films behind each value; coverage numbers and `null` when nothing is left out

## 3. Components

- [x] 3.1 `src/components/StatsTabs/ChartBlock.tsx`: `coverage` prop → secondary line under the title, an extra PNG band line (band height from the lines drawn), second caption line in the data table
- [x] 3.2 `HorizontalBarChart`, `BarChart`, `LineChart`: `extras` prop (tooltip lines read via `useLatest`, `hasExtras` in the memo deps, passed to `tableFromChartData`)
- [x] 3.3 `PeopleTab`, `RatingsTab`, `RuntimeTab`, `BoxOfficeTab`: render from the figure modules; pass `coverage` and a "Films" extra on every average chart; titles unchanged

## 4. Tests and docs

- [x] 4.1 `tests/app.spec.ts`: update expectations the rules change (Highest Rated Directors mock rows if they cross the pool cutoff; any genre-average test with < 5 films per genre); new: Box Office coverage line text from mocked rows; no coverage line when nothing is unknown; a tooltip or data table shows "Films" for "Average Vote by Genre"; a 1-vote 10.0 director is absent from "Highest Rated Directors" when 10+ films have 50+ votes; the coverage line follows a narrowed scope
- [x] 4.2 `tests/a11y.spec.ts`: Stats People/Box Office scans still pass with the coverage line (both themes)
- [x] 4.3 CLAUDE.md (statsHelpers / Stats tabs paragraphs: figure modules, coverage, extras, the split rule), README / features.txt (Stats tabs), `IDEAS.md` Batch I2 P1.1, P1.2, P3.1 marked done, `BUG_BACKLOG.md` §6 rows for the new modules, CHANGELOG
- [x] 4.4 Narrowed runs (wait for the go-ahead): `npx tsx --test tests/unit/chartTable.test.ts tests/unit/*Figures.test.ts tests/unit/statsRules.test.ts`, `npx eslint` on the changed files, `npm run type-check`, `npm run build && npm run check:bundle`, `npx playwright test --grep "Stats"`, `npx playwright test tests/a11y.spec.ts --grep "stats"` — done 2026-12-11: unit 165/165 (15 files), lint + type-check clean, check:bundle OK (landing 333/400 kB, Stats 53.3/60), e2e 182/183 then the WebKit smoke passed alone after `test.slow()` (it had passed every step but hit the 30 s timeout beside Chromium)
