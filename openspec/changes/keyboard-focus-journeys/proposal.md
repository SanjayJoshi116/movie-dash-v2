## Why

Focus is tested for navigation (page titles, sidebar, bottom nav), and `selectInDrawer` picks
options by keyboard, but no test finishes a task without the mouse or checks where focus lands when
a panel closes or a control disappears. One gap is visible in the code already: a filter chip's
"Remove …" button unmounts when pressed, so focus falls back to the page body and a keyboard user
starts again from the top (IDEAS.md Batch M P2.2).

## What Changes

- **Three keyboard-only e2e journeys** (no mouse, no `click()`):
  1. Movies: Tab to the search, type, Tab to a movie's name link, Enter opens the details drawer,
     Escape closes it, focus is back on that link — in table view and in grid view.
  2. Filters: open the Filters drawer with the keyboard, pick a genre, close it, remove the genre's
     chip with its "Remove …" button: focus lands on the next chip's remove button, or the previous
     one, or (no chips left) the Filters button; "Clear all" also returns focus to the Filters
     button.
  3. Add Movie: open the dialog, search (TMDB mocked), Tab to Import, Enter; the status line reads
     "Imported <title>"; Escape closes the dialog and focus is back on "Add Movie".
- **App fix** for journey 2: the active-filter chips keep focus inside the chip row when a chip
  removes itself, and hand it to the page's filter control when none is left (the Filters button on
  Movies, the Release Year Range slider on Stats, whose scope chips use the same component). Other journeys are expected to
  pass on antd's own focus return (drawer and modal restore focus to the element that opened them);
  any that doesn't is fixed here with a B-ID.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `accessible-ui`: two new requirements — focus returns to the control that opened a drawer or
  dialog when it closes; removing a filter chip or clearing all filters keeps focus on a sensible
  control.

## Impact

- `src/components/ActiveFilters.tsx` (focus hand-off after a removal), possibly
  `src/pages/Movies.tsx` (a ref to the Filters button passed down).
- Tests: the three journeys in the split area files (`movie-drawer.spec.ts`,
  `movies-filters.spec.ts`, `movies-mutations.spec.ts`).
- Docs: CLAUDE.md accessibility conventions (focus after chip removal), features.txt, IDEAS.md
  Batch M P2.2, CHANGELOG.
- After `e2e-split-by-area` (adds tests to its files).
