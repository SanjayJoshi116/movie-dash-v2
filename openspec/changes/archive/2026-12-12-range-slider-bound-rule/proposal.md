## Why

`RangeSlider`'s `keepUntouched` decides which committed bound survives a slider commit. It matches by index, then by the other bound when the handles crossed, uses each bound at most once, and compares in slider positions on a log track. This is the rule behind "a drill-down's 3.999 stays 3.999". Yet it sits inline in a component, and only one e2e test touches it: no crossed handles, no log track. A regression would silently round a drill-down bound or swap a revenue bound (IDEAS.md Batch N P2.1).

## What Changes

- Move the rule and the handle-value lookup out of `RangeSlider.tsx` into pure functions in `src/utils/filterSpans.ts`, beside `alignToStep`. `keepUntouchedBounds(value, next, track)` and `boundAt(value, position, track)` take a track (`min`, `max`, `step`, optional `toSlider`/`fromSlider`). `RangeSlider` calls them; its behaviour is unchanged.
- Unit tests in `tests/unit/filterSpans.test.ts`:
  - one handle moved;
  - the handles crossed, with the untouched bound arriving at the other index;
  - both handles moved;
  - an off-step committed bound (3.999 on a 0.1 track) kept;
  - a log-scale revenue track (positions compared, the moved end converted back to dollars);
  - the tooltip value of a handle sitting on a committed bound.
- The range-control requirement gains scenarios for crossed handles and the revenue track.
- Doc only: `useLatest`'s comment says why it isn't React 19.2's `useEffectEvent`: those functions may only be called from effects, and Chart.js callbacks and DOM handlers call `useLatest` values (IDEAS.md Batch N P3.2).

## Capabilities

### New Capabilities
(none)

### Modified Capabilities
- `movie-browsing`: "Range controls keep bounds the user didn't change" gains scenarios for crossed handles and for the order-of-magnitude revenue track. The rule itself is unchanged.

## Impact

- `src/utils/filterSpans.ts` (two new pure functions), `src/components/RangeSlider.tsx` (calls them), `src/hooks/useLatest.ts` (comment), `tests/unit/filterSpans.test.ts`.
- No visible change. The Movies filter sliders and the Stats year slider keep their behaviour.
