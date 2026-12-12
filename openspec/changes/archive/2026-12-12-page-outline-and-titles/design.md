## Context

`PageTitle` (antd `Title level={3}`) sets `document.title` through `setDocumentTitle(page)` and takes focus after a client-side navigation. `DashboardSection` is level 4 (styled 16 px), Dashboard's `CtaCard` ("Explore More") and Stats' `ChartBlock` level 5; the Dashboard mini-chart cards title themselves with plain text, not a heading. The movie drawer's own title (level 5) sits in a dialog, which starts its own heading context. The axe scans (`expectNoA11yViolations`) run with the WCAG 2.1 A/AA tags only, so the best-practice rule `page-has-heading-one` never runs; every scan in `tests/a11y.spec.ts` covers the whole page.

## Goals / Non-Goals

**Goals:** one h1 per page with the same look; no skipped levels on Dashboard and Stats; the axe rule in the scans; richer tab titles from what the address already names.

**Non-Goals:** the Dashboard drawer's title (it is local state, not in the address); the movie drawer's own heading; changing any heading text.

## Decisions

- **Real headings, not a hidden h1** (settled with the user 2026-12-12): `PageTitle` becomes `level={1}`, `DashboardSection` and `ChartBlock` `level={2}`, `CtaCard` `level={3}`. Their look comes from one place: App.tsx's ConfigProvider sets the Typography heading tokens per level from antd's defaults (`getDesignToken()`): h1 = antd's level-3 size and line height, h2/h3 = level 5 (16 px). No inline font sizes, and every future Title of a level gets the same size.
- **The axe rule** runs in the same pass as the WCAG tags, enabled by rule id (`.options({ rules: { 'page-has-heading-one': { enabled: true } } })` before `.withTags`: axe's `ruleShouldRun` honours a rule's own `enabled` before the tag filter), its violations reported with the WCAG ones and allow-listable the same way, but failing at any impact: axe rates this rule "moderate", which the serious/critical filter would let through. Only whole-page scans (no `include`) run it. Adding `best-practice` to the tag list would bring in every other best-practice rule.
- **Titles take parts**: `setDocumentTitle(...parts)` joins the non-empty parts with " · " and appends the app name. `PageTitle` gains an optional `context` (the leading part); its effect depends on `[title, context]`. Movies passes the open movie's label (`Name`, plus " (YYYY)" from `movieNumbers(movie).year` when known) only while the drawer shows a catalogue row; Stats passes the active tab's label. Error boundaries keep "Something went wrong".
- **Focus is unchanged**: `PageTitle` still moves focus only on mount after a navigation, so a context change (opening the drawer, switching tab) doesn't move focus.

## Risks / Trade-offs

- antd's `Title level={1}` carries its own margin and weight rules: the inline style must set `fontSize`, `lineHeight` and keep the current margin, or the page header shifts. Check Dashboard, Movies, Stats and the 404 page in both themes.
- The Stats title now changes with each tab switch (`?tab=` REPLACE), which is the point; tests that expect "Statistics Dashboard · MovieDash" on Stats with data move to "Overview · Statistics Dashboard · MovieDash". The failed-first-load case keeps the plain title (no tabs render).
