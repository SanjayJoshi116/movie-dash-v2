## Context

`usePersistedFilters(defaults, preset)` owns the filter state: initial state = sanitized `preset` (written to `sessionStorage`) else the sanitized saved filters else defaults; every `setFilters` writes `sessionStorage`. `Movies.tsx` reads `location.state.presetFilters`, passes it in, clears the router state in a mount effect, clamps ranges to the data once after the first load (render-phase), and debounces the search (`useDebounce`, clear applies at once). `useDrillDown` intersects a preset with Stats' year scope and calls `navigate('/movies', { state: { presetFilters } })` (lint allows that only there). Precedent for URL sync: Stats' `?tab=` effect with `{ replace: true }`. The route `ErrorBoundary`'s `resetKey` ignores a REPLACE that only changes the query; `ScrollToTop` keys on `pathname`; `PageTitle` focus is mount-only — none of them react to query-only replaces.

## Goals / Non-Goals

**Goals:** every filtered view addressable; drill-downs reloadable; Back after a drill-down returns to the chart; the session-restore model kept when the address has no parameters.

**Non-Goals:** sort, page, view (table/grid) or selection in the address (Batch H P2.1); Stats' year range in the address (Batch I1 P2.4); history entries per filter edit.

## Decisions

**1. Encoding (`src/utils/filterUrl.ts`).** `filtersToSearch(filters, searchTerm)` → `URLSearchParams` string; `filtersFromSearch(search, defaults)` → `Partial<FilterState> | null` (`null` = no recognised filter parameter). Parameters, in this fixed order, only when non-default: `q` (trimmed debounced search), `lang`, `genre`, `director` (repeated, one value each — names may contain commas, so no joined lists), `year`, `vote`, `runtime`, `revenue` as `lo-hi` (non-negative numbers, `vote` up to 3 decimals; a value that doesn't parse, or `lo > hi`, drops that field). Output goes through `sanitizeFilters`, so the address is as untrusted as storage. Unknown parameters are ignored and dropped on the next rewrite. Alternative: one JSON/base64 `f=` parameter — unreadable and not hand-editable.

**2. Initial state precedence.** In `usePersistedFilters`' initializer: address filters (if `filtersFromSearch` returns non-null) → saved session filters → defaults. Address filters are written to `sessionStorage` like today's preset (idempotent under StrictMode). The `preset` parameter is replaced by the parsed address; `location.state.presetFilters` and the router-state clearing effect go away.

**3. State → address: an effect with `replace`.** After render, if `filtersToSearch(filters, searchTerm)` differs from `location.search`, `navigate({ search }, { replace: true })` — the Stats `?tab=` pattern (syncing the URL is external-system work). It uses the *debounced* search, so typing doesn't rewrite the address per keystroke, and runs after the one-time range clamp, so a clamped range shows in the address. A bare `/movies` visit restoring session filters therefore ends at an address with them.

**4. Address → state while mounted.** Edits never push, so the only in-page address changes not made by the effect are a user editing the address bar (full reload, handled by 2) and Back/Forward between two Movies entries (only reachable by drilling down twice via another page, which remounts Movies). A render-phase check compares `location.search` with the last value the effect wrote (a ref); if they differ and parse to filters, those filters are applied once. This keeps a same-page navigation (e.g. a future "View all" link to `/movies?…` while on Movies) correct without a remount.

**5. Drill-downs build an address.** `useDrillDown` keeps the scope intersection and calls `navigate('/movies?' + filtersToSearch({ ...DEFAULT_FILTERS, ...presetFilters }, ''))` (a push). The lint rule against `presetFilters` in `navigate` state stays and loses its exception; its message points to `useDrillDown`.

**6. Tests.** `tests/unit/filterUrl.test.ts`: round trip over representative states, repeated params, `&`/`,`/accents in names, `3.999` votes, large revenues, invalid ranges, unknown params, empty → `''`. e2e: bookmark/new tab (`context.newPage()` is lint-banned → `page.goto` the captured URL after clearing `sessionStorage`), reload after drill-down, Back after drill-down, three edits + one Back, invalid param, storage blocked + reload. Existing `toHaveURL('/movies')` checks (about 10) become `expectMoviesPage(page)` (pathname check) in `tests/helpers.ts`.

## Risks / Trade-offs

- [Filter Persistence semantics shift: a reload now prefers the address] → the address always equals the session state (effect keeps them equal), so a reload shows the same filters as before; only an address edited by hand differs, which is the point.
- [Long addresses for many selected directors] → browsers accept well over 2,000 characters; ~2,000-row catalogue facets can't plausibly exceed that in normal use.
- [Search text in the address ends up in browser history] → single-user local app; the text is the user's own query about their own catalogue.
- [Effect-driven replace re-renders Movies once more per filter change] → query-only REPLACE doesn't remount, reset the error boundary, scroll or move focus (see Context); cost is one cheap render.
