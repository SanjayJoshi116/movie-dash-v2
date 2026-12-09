## Why

The desktop Sidebar's navigation is an antd `Menu`, which renders `role="menu"` / `role="menuitem"` around each link. The ARIA menu pattern is for application command menus: screen readers announce "menu", expect arrow-key navigation, and here a link sits nested inside a menuitem. Site navigation should be a list of links, which is what the phone layout's BottomNav already is.

The app uses `Menu` nowhere else (only antd Table's filter dropdown does, on the Movies route), yet it is forced onto the landing route through `ANTD_EVERY_ROUTE`: its 37 modules (`antd/es/menu`, `@rc-component/menu`) sit in `vendor-antd-shell`, about 23 kB gzip as source (an estimated 10–15 kB of the shipped chunk).

IDEAS.md Batch D P2.1 (reviewed 2026-12-09).

## What Changes

- The Sidebar renders its three sections as a list of links inside the existing `<nav aria-label="Main">`, with `aria-current="page"` on the current one, highlighted with the theme's accent text colour (as BottomNav does).
- Collapsed, each link shows only its icon, keeps its section name as its accessible name, and shows the name in a tooltip on hover and focus.
- Keyboard: Tab moves between links (no arrow-key menu behaviour). The collapse toggle, the brand link and the Sider container are unchanged.
- `Menu` leaves the landing route: it is dropped from `ANTD_EVERY_ROUTE`, its theme tokens leave `App.tsx`, and the bundle check's landing denylist gains antd `menu`, so it can't return unnoticed.

## Capabilities

### New Capabilities
(none)

### Modified Capabilities
- `accessible-ui`: desktop site navigation is a list of links with a current-page marker, not an ARIA menu.

## Impact

- Client: `src/components/Sidebar.tsx`, `src/App.tsx` (Menu tokens removed), `src/index.css` (nav link classes, no `@media`).
- Build: `vite.config.ts` (`ANTD_EVERY_ROUTE`), `scripts/bundleChecks.ts` (`LANDING_DENYLIST`), its unit test.
- Tests: the Navigation suite in `tests/app.spec.ts` already finds links by role and exact name inside the `Main` landmark; the a11y scans re-run.
- Docs: CLAUDE.md (chunking list, antd 6 notes about Menu tokens), IDEAS.md Batch D.
- Relation: if `shell-theme-contrast` lands first, the removed Menu tokens are already reading from `src/theme/tokens.ts`; either order works.
