## Why

Four small Movies-page problems from the Batch G review (`IDEAS.md` P1.4, P2.7, P2.8, P3.7,
2026-12-10):
- **The revenue slider can't be aimed.** On the real catalogue, 919 films with revenue run from $10
  to $2.92B (median $129M). On the linear track 53 % of them sit in the first 5 %, and the whole
  $10M–$100M band (280 films) is about 3 % of it: a key press or two.
- **The view and page size are forgotten.** Table/Grid and both page sizes are component state, so
  every visit to Movies starts again from Table (Grid on phones) and 10/12 rows.
- **The Dashboard promises a feature that doesn't exist.** Its Movies card says "Search, filter, and
  compare every movie"; there is no compare.
- **The Filters "active" dot is hard to see on light.** It is a hardcoded `#38bdf8`, about 2:1
  against the light toolbar, below the 3:1 a non-text indicator needs.

## What Changes

- The revenue slider spreads its track by order of magnitude ($1M, $10M, $100M, $1B evenly
  spaced). Revenue at or below $1M sits at the left end, and the two ends are still exactly the
  data's lowest and highest revenue. Bounds the user moves are rounded to two significant figures
  ($12M, $150M). Bounds the user didn't move keep their exact value. Chips and the address keep
  showing real dollar amounts. When the data spans less than ten times $1M, the slider stays
  linear. Its handles announce dollar amounts, not track positions.
- The Movies page remembers the chosen view (Table/Grid) and each view's page size in this
  browser. It saves them only when the user changes them; until then the phone/desktop default
  applies. With storage blocked the page works as today.
- The Dashboard card reads "Search and filter every movie".
- The Filters dot uses the theme's accent text colour (`#818cf8` dark, `#4f46e5` light), at least
  3:1 on both themes.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `movie-browsing`: revenue range on an order-of-magnitude scale (the keyboard-step requirement
  changes for revenue); view and page size remembered.
- `accessible-ui`: the active-filters indicator has visible contrast on both themes.

## Impact

- `src/utils/filterSpans.ts` (a pure `logScale(min, max)`), `src/components/RangeSlider.tsx` (an
  optional `scale`, handle value text), `src/components/FiltersDrawer.tsx` (revenue slider).
- `src/pages/Movies.tsx` (view, dot colour), `src/components/MovieTable.tsx` and
  `src/components/MovieCardGrid.tsx` (page size), a small storage helper, `src/pages/Dashboard.tsx`
  (copy).
- Tests: `tests/unit/filterSpans.test.ts`, `tests/unit/themeTokens.test.ts` (dot contrast), e2e
  revenue slider tests (the keyboard-step expectation changes), view/page-size tests. No server
  change, no new dependency.
- Lands after `movies-filter-facets` (both touch `FiltersDrawer.tsx` and `Movies.tsx`).
