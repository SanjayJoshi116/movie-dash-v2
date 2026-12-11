## Why

The details drawer is a dead end: its director, genres, cast, company, country and keywords are plain text although every one of them is now a Movies filter (`movies-filter-facets`), reading several films means closing and reopening the drawer for each, and an open movie has no address, so it can't be reloaded, bookmarked, opened in a new tab or closed with Back (IDEAS.md Batch H P2.2, P2.3, P2.4).

## What Changes

- **Drill down from the drawer**: director, each genre, each actor, the company, the country and each keyword are buttons that open the Movies page filtered to that value (a new history entry, as every drill-down), from the Movies page and from the Dashboard drawer alike.
- **A URL per movie**: on the Movies page, opening a movie adds `movie=<id>` to the address (a new history entry), so Back closes the drawer, a reload or bookmark reopens it, and the address can be opened in a new tab. Closing removes the parameter. An id that isn't in the catalogue shows a "Movie not found" notice and drops the parameter.
- **Real links**: the movie name in table rows and grid cards becomes a link to that address, so middle-click / Ctrl-click opens the movie in a new tab; a plain click opens the drawer as today.
- **Browse inside the drawer** (Movies page): Previous / Next buttons and the ←/→ keys step through the list in its on-screen order (filters and sort applied), with "12 of 42" in the header; stepping replaces the address entry, so Back still closes the drawer.
- The Dashboard keeps its own drawer (no address, no Previous/Next): its movies aren't a list on screen, and the landing route stays free of Movies-page code.

## Capabilities

### New Capabilities

### Modified Capabilities
- `movie-browsing`: new requirements for the movie address, drawer drill-downs and browsing.
- `accessible-ui`: movie names in the table and grid are links that keep the existing names and described details.

## Impact

- `src/pages/Movies.tsx` (selected movie derived from the address, open/close/step), `src/utils/filterUrl.ts` (`movie` parameter in the page address builder from `movies-sort-model`), `src/components/MovieDrawer.tsx` (drill-down buttons, optional `browse` prop), `src/components/MovieTable.tsx` / `MovieCardGrid.tsx` (name links), `src/contexts/DrilldownContext.tsx` (used from the drawer).
- e2e helpers (`movieCards`, name-button selectors) and drawer tests; a11y scans of table, grid and drawer.
- Lands after `movies-sort-model` (shares the address builder) and `movie-drawer-details` (the drawer's field layout).
