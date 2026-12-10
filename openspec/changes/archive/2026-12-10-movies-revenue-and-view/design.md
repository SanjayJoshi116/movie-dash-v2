## Context

`RangeSlider` (`src/components/RangeSlider.tsx`) wraps antd `Slider`: a live `draft` while dragging,
`onCommit` on release, and `keepUntouched`, which keeps a committed bound exact when the slider
reports its step-aligned value (`alignToStep`). The revenue slider in `FiltersDrawer.tsx` is linear
from `revenueMin` to `revenueMax` with `step = niceStep(span / 100)`; a commit that reaches both ends
clears the filter (`null`). There are no revenue drill-downs: only the drawer and the address set the
revenue range. `MovieTable`/`MovieCardGrid` keep `pageSize` in component state (options 5/10/20/50
and 12/24/48/96); `Movies.tsx` keeps `view` and applies the phone default once (`viewDefaulted`).
The theme's choice is the model for preferences: saved only on a user action, try/catch around
storage, keys prefixed `movieDash_`.

## Goals / Non-Goals

**Goals:**
- A revenue track where every order of magnitude above $1M gets the same length, with the existing
  exact-bound guarantees.
- View and page size survive leaving the page and restarting the browser.

**Non-Goals:**
- Log scales for the other sliders (year, vote and runtime are not skewed).
- Number inputs beside the sliders (P2.9, removed on review).
- Syncing the view between open tabs.

## Decisions

**1. A pure `logScale(min, max)` in `filterSpans.ts`** returns `{ toSlider, fromSlider, steps }` or
`null` (linear) when `max < 10 × max(min, LOG_FLOOR)`, `LOG_FLOOR = 1_000_000`. The track runs over
positions `0…100` (step 1, so a key press is one hundredth of the track). With
`lo = max(min, LOG_FLOOR)`:
- `fromSlider(0) = min`, `fromSlider(100) = max` exactly; in between
  `lo × (max / lo)^(p / 100)`, rounded to two significant figures and clamped to `[min, max]`.
  Where two figures would give a position the same amount as a neighbour (small spans: on
  $1M–$11M a step is ~2.4 %), the fewest extra figures that keep it between its neighbours are used,
  so every key press changes the value.
- `toSlider(v)` = 0 for `v ≤ lo`, else `100 × log(v / lo) / log(max / lo)`, clamped to `[0, 100]`.

*Alternative:* the data's 1st percentile as the floor. Rejected: it moves with every import, and on
the real CSV it is near $1M anyway; a fixed $1M gives stable decade marks. *Alternative:* a quantile
(rank) track. Rejected: a position then means "the n-th film", not an amount, and the chips show
amounts.

**2. `RangeSlider` takes an optional `scale`.** With it, the `Slider` works in positions: `draft`
and `value` are mapped with `toSlider`; `keepUntouched` compares the reported positions with the
aligned positions of the committed values (as today, in slider units) and returns the committed
value for an untouched end, else `fromSlider(position)`. The tooltip formatter and
`ariaValueTextFormatterForHandle` receive dollars. Without `scale`, behaviour is unchanged.
`RangeSlider` also passes `ariaValueTextFormatterForHandle` from its tooltip formatter for every
slider, so handles announce what the tooltip shows.

**3. "Covers everything" stays in dollars:** the drawer still clears the filter when the committed
range reaches `revenueMin` and `revenueMax`, which positions 0 and 100 map to exactly.

**4. Preferences: `src/utils/preferences.ts`** with `readPref(key, allowed)` and `writePref(key,
value)`, both try/catch. Keys `movieDash_moviesView`, `movieDash_tablePageSize`,
`movieDash_gridPageSize`. Read once in each component's state initialiser and validated against the
offered options; written only in the change handlers. `Movies.tsx` applies the phone default only
when no view is saved. `localStorage`, not `sessionStorage`: the choice is a preference like the
theme, unlike filters, which are per tab.

**5. The dot takes `THEME[isDark ? 'dark' : 'light'].accentText`** from `src/theme/tokens.ts`.
`tests/unit/themeTokens.test.ts` gets a 3:1 check of both values against the toolbar background
(both gradient stops of each theme's `--filters-bg`, through the shared WCAG helpers in `tests/unit/contrast.ts`).

## Risks / Trade-offs

- [Rounding could make a key press change nothing] → extra figures where neighbours would
  collide (decision 1).
- [Films between `min` and $1M can't be singled out by the slider] → they are few (p10 is $5.4M);
  the address accepts any bounds.
- [A saved page size from an older option list] → ignored by validation (spec: "no longer offered").
- [The e2e keyboard-step test encodes the linear step] → updated in this change.
