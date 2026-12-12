## Why

Every page's main heading is an h3 (`PageTitle`), Dashboard sections are h4 and chart cards h5, and the only h1 in the app is the crash screen's. Screen-reader users who jump to "heading level 1" find nothing, and inside a Stats tab the outline skips from h3 to h5. The browser tab title is "<Page> · MovieDash" even when the address names an open movie or a Stats tab, so history entries and bookmarks look alike (IDEAS.md Batch O P1.1, P3.1).

## What Changes

- `PageTitle` renders the page title as the page's one level-1 heading, keeping today's size; Dashboard section titles become level 2 and the Dashboard "Explore More" cards (`CtaCard`) level 3; Stats chart cards (`ChartBlock`) become level 2, one below the page title. Headings never skip a level.
- The accessibility scans also run axe's `page-has-heading-one` rule on every main view, so a page without a level-1 heading fails.
- The browser tab title names what is open: "Heat (1995) · Movies · MovieDash" while a movie's details are open on the Movies page, "Ratings · Statistics Dashboard · MovieDash" on a Stats tab; closing the details goes back to "Movies · MovieDash".
- e2e assertions that select Dashboard sections by `level: 4` and the Stats tab-title assertions are updated.

## Capabilities

### New Capabilities

### Modified Capabilities
- `accessible-ui`: every page has one level-1 heading and an outline without skipped levels; the browser tab title names the open movie or Stats tab.

## Impact

- `src/components/PageTitle.tsx`, `src/utils/documentTitle.ts`, `src/components/DashboardSection.tsx`, `src/pages/Dashboard.tsx` (`CtaCard` title), `src/components/StatsTabs/ChartBlock.tsx`, `src/pages/Movies.tsx`, `src/pages/Stats.tsx`.
- `tests/helpers.ts` (the axe scan), `tests/dashboard.spec.ts`, `tests/navigation.spec.ts`, `tests/edge-cases.spec.ts` (title and heading assertions), a new heading/title test.
- No API, data or dependency change.
