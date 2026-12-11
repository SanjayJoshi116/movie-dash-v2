## Why

The e2e suite finds chart elements by sweeping the canvas for the pointer cursor (`findPointer`,
`pointerRuns`, `clickVerticalBar`, `isPointerAt`, `firstPaintedX`; 28 call sites in
`tests/app.spec.ts`). Each sweep moves the mouse step by step, so it is slow. It is tied to pixel
layout, and once hit a neighbouring year under a loaded parallel run. The three Batch I2 changes
(`stats-honest-averages`, `stats-film-clicks`, `stats-tabs-regroup`) add many chart click tests. They
should click exact element centres instead (IDEAS.md Batch J P2.4, decided 2026-12-11: a dev-only
registry, used by new tests, old tests migrated when touched).

## What Changes

- In development builds only, every chart wrapper registers its Chart.js instance under its card
  title in a `window.__charts` map, and removes it on unmount. The production build contains
  none of this code, and `check:bundle` verifies that.
- `tests/helpers.ts` gains `chartElementPoint(page, title, index, datasetIndex = 0)` (page
  coordinates of an element's centre) and `clickChartElement(page, title, index)`.
- New chart tests use them. The existing pointer-scan helpers stay for old tests until those are
  touched, and for one smoke test that checks the pointer cursor and the click agree. The chart
  wrappers promise that agreement, and the tests still rely on the cursor.
- No user-visible behaviour changes, so no spec delta (`skip_specs`).

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

(none — test infrastructure only)

## Impact

- New `src/components/Charts/chartRegistry.ts` (`useChartRegistry(chartRef)`). All chart wrappers
  pass a `ref` to their react-chartjs-2 component and call it.
- `scripts/bundleChecks.ts` / `check-bundle.ts`: a check that no built asset contains the registry
  key (`__charts`), unit-tested in `tests/unit/bundleChecks.test.ts`.
- `tests/helpers.ts`: the two helpers; `tests/app.spec.ts`: one existing Dashboard bar test
  converted as the worked example, plus the cursor = click smoke test.
- Order: before the Batch I2 changes, so their tests can use the helpers. It touches every
  wrapper's import line, so rebase whichever lands second.
