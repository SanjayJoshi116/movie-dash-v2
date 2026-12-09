## Why

Two places in the app shell are still hard to read, and both come from colours written out in several files where one copy was fixed and another wasn't (the same cause as B203, B209, B210 and B230):

- The app-level error view (the outermost error boundary, outside the theme provider) renders antd's default light-theme heading, `rgba(0,0,0,.88)`, on the dark page that `index.html` paints: about **1.08:1**, at the moment the user most needs to read it.
- The top bar's movie count is `#818cf8` on a faint indigo tint in both themes: **2.57:1** on the light theme. The axe scans miss it, because axe can't resolve a translucent background and reports the check as *incomplete*, not as a violation.

IDEAS.md Batch D P1.1, P1.2 and P2.3 (reviewed 2026-12-09).

## What Changes

- The outermost error view no longer uses antd. It is plain HTML styled with the theme's CSS variables, so it is readable in both themes even when the crash is inside antd or the theme provider. It keeps its one action, reloading the page.
- The page-level error view for a failed page download says the app may have been updated as well as the connection, and makes "Reload page" its primary action ("Try Again" stays).
- The top bar's movie count uses the theme's accent text colour (`#4f46e5` on light, 5.42:1; `#818cf8` on dark as today).
- One per-theme colour module feeds the antd theme and the shell's inline styles. A unit test checks that `index.css`'s variables and `index.html`'s pre-paint colours carry the same values, and that the shell's text/background pairs reach 4.5:1, so a fix can't land in one copy only.
- Both contrast bugs are logged in `BUG_BACKLOG.md` (next B-IDs) and closed by this change.
- Not included: moving the page-level stat-card and chart accent hexes (Dashboard, Stats, Movies, MovieDrawer) into the module. Other IDEAS sections own those; they can adopt it later.

## Capabilities

### New Capabilities
(none)

### Modified Capabilities
- `accessible-ui`: the app-level error view is legible in both themes; a failed page download points at an update and offers reload first; the catalogue count is legible on the light theme.
- `design-system`: the shell's theme colours come from one source, checked against the CSS and the pre-paint page.

## Impact

- Client: `src/main.tsx`, new `src/components/AppCrashBoundary.tsx` (plain-HTML outer boundary), `src/components/TopBar.tsx`, `src/components/Sidebar.tsx`, `src/App.tsx`, new `src/theme/tokens.ts`, `src/index.css` (crash-view classes).
- Tests: new `tests/unit/themeTokens.test.ts`; the e2e chunk-load test's message check (`tests/app.spec.ts`).
- Docs: CLAUDE.md (antd 6 notes, theme paragraph), `BUG_BACKLOG.md`, IDEAS.md Batch D.
- No server change, no new dependency, no bundle-budget effect worth measuring (a few hundred bytes).
