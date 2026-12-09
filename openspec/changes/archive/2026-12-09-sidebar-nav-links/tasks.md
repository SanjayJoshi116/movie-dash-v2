## 1. Sidebar

- [x] 1.1 Record `vendor-antd-shell`'s gzip size from `npm run build && npm run check:bundle` (before) *(measured 2026-12-09 on a worktree of 0.15.0: 349.31 kB raw, 107.43 kB gzip; landing 333.04 kB gzip)*
- [x] 1.2 `Sidebar.tsx`: replace `Menu` with a `<ul>` of `<Link aria-current>`s inside the existing `<nav aria-label="Main">`; collapsed links icon-only with `aria-label` and a right-placed `Tooltip`
- [x] 1.3 `index.css`: `.side-nav*` styles for both themes (selected/hover with `--accent-text`, a selected-background variable per theme, visible focus ring; no `@media`)
- [x] 1.4 `App.tsx`: remove the dark and light `Menu` token blocks

## 2. Bundle

- [x] 2.1 `vite.config.ts`: drop `menu` from `ANTD_EVERY_ROUTE`
- [x] 2.2 `scripts/bundleChecks.ts`: add antd `menu` to the landing denylist; extend `tests/unit/bundleChecks.test.ts`
- [x] 2.3 Record the after size; note the saving in the CHANGELOG entry *(after: 326.07 kB raw, 101.23 kB gzip, so −6.2 kB; landing 327.48 kB gzip, −5.6 kB; Movies first visit 155.60 → 161.74 kB gzip, since antd Table's filter dropdown now brings Menu there)*

## 3. Tests

- [x] 3.1 e2e (Navigation suite): the Main landmark has no `menu`/`menuitem` roles; the current link has `aria-current="page"`; collapsed links keep their names and show a tooltip on focus; Tab moves between links
- [x] 3.2 Check both themes, expanded and collapsed, by eye against the current look *(2026-12-09, Playwright screenshots: restored the dark theme's 3px left accent bar on the current link, which the old Menu had)*

## 4. Docs and verification

- [x] 4.1 CLAUDE.md: chunking bullet (`ANTD_EVERY_ROUTE` contents), antd 6 notes (no Menu tokens), Sidebar description in Accessibility conventions; IDEAS.md Batch D P2.1 status
- [x] 4.2 `npm run lint`, `npm run build`, `npm run check:bundle`, `npm run test:unit`, `npm run test:e2e` (when the user allows test runs)
