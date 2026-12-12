## Context

`ActiveFilters.tsx` renders a `role="list"` of antd `Tag`s, each holding a real
`<button className="chip-remove-button">` ("Remove <chip>") whose `onClick` is `chip.onClose`, plus a
"Clear all" button. Removing a chip re-renders the list without it, so the focused button unmounts
and the browser moves focus to `<body>`. antd 6's Drawer (`@rc-component/drawer`) and Modal
(`@rc-component/dialog`, `focusTriggerAfterClose` default true) restore focus to the element focused
before they opened, if it is still in the document and not inside the panel. The Movies details
drawer closes with `navigate(-1)` (address-opened movies REPLACE), which re-renders the page but
keeps the row and card elements (stable keys).

## Goals / Non-Goals

**Goals:** prove the three journeys by keyboard only; fix the chip focus loss; fix any journey that
antd's restore doesn't cover.

**Non-Goals:** a site-wide focus audit; roving tab index for the chip list; focus return on the
Dashboard or Stats drawers (same component; can follow if these pass); screen-reader announcements
beyond the existing status line.

## Decisions

1. **Focus hand-off computed before removal.** The remove handler records the chip's index, calls
   `onClose`, then (after the list re-renders, in a layout effect keyed on the chip count) focuses
   the button now at that index, else the one before, else calls `focusWhenEmpty()`. *Alternative:* keep a
   ref per chip and focus the next ref before removing — fragile when the next chip's identity
   changes with the filters.
2. **The page says where focus goes when no chip is left.** `ActiveFilters` stays presentational
   and takes an optional `focusWhenEmpty()` callback: `Movies.tsx` focuses its Filters button (a
   ref), `Stats.tsx` focuses the Release Year Range slider's minimum handle. The chip row isn't
   rendered once empty, so it can't be the target itself.
3. **Keyboard-only means no `click()` and no `focus()` in the journey tests.** The tests use
   `keyboard.press('Tab'|'Enter'|'Escape')` from a known start (the search box, reached by Tab from
   the page heading), and assert `toBeFocused()`. Mocks: `mockMovies()` rows, TMDB search and import
   routed as in the existing Add Movie tests.
4. **Grid view: the name link is the focus target.** The card itself isn't focusable (B229); the
   journey asserts the card's `.movie-name-button` link.

## Risks / Trade-offs

- [antd restores focus to the wrong element after `navigate(-1)` re-renders] → the journey shows it;
  then the drawer's `afterOpenChange` restores focus explicitly to the opener (recorded on open), a
  B-ID logged.
- [Tab order differs between Chromium and WebKit] → the journeys run on Chromium only (the
  `chromium` project); WebKit's smoke keeps its mouse/tap flows.
