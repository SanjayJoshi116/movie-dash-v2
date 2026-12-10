## 1. Encoding

- [x] 1.1 `src/utils/filterUrl.ts`: `filtersToSearch`, `filtersFromSearch` (design 1), output through `sanitizeFilters`
- [x] 1.2 `tests/unit/filterUrl.test.ts` (design 6 cases)

## 2. Filter state

- [x] 2.1 `usePersistedFilters`: initial state address → session → defaults; address filters saved to `sessionStorage`; `preset` parameter replaced (design 2)
- [x] 2.2 `Movies.tsx`: drop `location.state.presetFilters` and the router-state clearing effect; add the state → address `replace` effect using the debounced search, after the range clamp (design 3)
- [x] 2.3 `Movies.tsx`: render-phase address → state apply when `location.search` differs from the last written value (design 4)
- [x] 2.4 `DrilldownContext.tsx`: push `/movies?…` built with `filtersToSearch`; scope intersection unchanged (design 5)
- [x] 2.5 `eslint.config.mjs`: `presetFilters` rule without the `DrilldownContext.tsx` exception (drop its `pick()` block if now empty); `tests/unit/lintRules.test.ts` test name/message

## 3. e2e

- [x] 3.1 `tests/helpers.ts` `expectMoviesPage(page)`; replace exact `toHaveURL('/movies')` checks that can now carry parameters
- [x] 3.2 New tests: bookmark → fresh session opens the same filters; drill-down + reload keeps the filter; Back after a Stats drill-down shows the tab; three edits + one Back returns to the Dashboard; `?genre=…&year=banana`; storage blocked + reload keeps filters; bare `/movies` in a fresh session has no parameters
- [x] 3.3 Existing Filter Persistence and drill-down suites pass unchanged apart from 3.1 — ✅ CI green on 6804e8d (2026-12-09)

## 4. Docs and verification

- [x] 4.1 CLAUDE.md: `usePersistedFilters` (address first), drill-downs (address, not router state), lint list (`presetFilters` without exception), Movies page notes; IDEAS.md Batch E P2.1 status and the pointers in Batches F (P2.4), G (P2.1, P3.2), H (P2.1), I1
- [x] 4.2 `npm run lint`, `npm run type-check`, `npm run test:unit`, `npm run test:e2e` (when the user allows test runs) — ✅ CI green on 6804e8d (2026-12-09)
