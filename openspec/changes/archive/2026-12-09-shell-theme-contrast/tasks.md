## 1. Backlog

- [x] 1.1 Log the app-level error view contrast (1.08:1, dark) and the light-theme count badge (2.57:1) as the next two B-IDs in `BUG_BACKLOG.md` §3, pointing at this change

## 2. Colour source

- [x] 2.1 Add `src/theme/tokens.ts` (per-theme `THEME`, values copied from `App.tsx`/`index.css` unchanged)
- [x] 2.2 `App.tsx`: ConfigProvider tokens, `accentText` and the Menu tokens read `THEME`
- [x] 2.3 `Sidebar.tsx` `ACCENT` and `TopBar.tsx` badge read `THEME`; the badge text uses `var(--accent-text)`
- [x] 2.4 `tests/unit/themeTokens.test.ts`: CSS/HTML values equal `THEME`; the shell's text/background pairs ≥ 4.5:1 in both themes; fails naming the colour when a variable is missing

## 3. Error views

- [x] 3.1 `AppCrashBoundary` (separate from `ErrorBoundary`): plain-HTML fallback (no antd), `role="alert"`, `<h1>`, message, native "Reload page" button; `.app-crash*` classes in `index.css` from the theme variables (no `@media`)
- [x] 3.2 `main.tsx`: the outer boundary is `AppCrashBoundary`
- [x] 3.3 Route boundary, `ChunkLoadError` case: new message ("may have been updated, or the connection was lost"), "Reload page" primary and first, "Try Again" kept
- [x] 3.4 Update the e2e chunk-load test for the new message/button order if it checks them
- [x] 3.5 Check the outer view by hand in dark and light (temporary throw in `App`, removed afterwards)

## 4. Docs and verification

- [x] 4.1 CLAUDE.md: theme paragraph (`src/theme/tokens.ts` + drift test), the outer `ErrorBoundary` note; IDEAS.md Batch D P1.1/P1.2/P2.3 status; mark the B-IDs fixed
- [x] 4.2 `npm run lint`, `npm run type-check`, `npm run test:unit`, `npm run test:e2e` (when the user allows test runs)
