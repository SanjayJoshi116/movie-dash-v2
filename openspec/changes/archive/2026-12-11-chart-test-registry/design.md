## Context

Wrappers render react-chartjs-2 components (`Bar`, `Line`, `Doughnut`, `Scatter`, `Chart` for
the matrix; radar/polar until `stats-tabs-regroup` deletes them). None keeps a `ref`. Each
canvas is named by its card title through `ChartTitleContext` (`useChartA11yProps`). e2e runs on
`vite --port 3100` (dev mode, `import.meta.env.DEV === true`). `npm start` / CI's `vite build`
is production. `check:bundle` already reads every `dist/assets/*.js`.

## Goals / Non-Goals

**Goals:**
- Exact, layout-independent element coordinates for tests, with zero production footprint.

**Non-Goals:**
- Migrating all 28 old call sites now (decided: only when a test is touched).
- Reading chart *data* through the registry. Tests keep using the data table, recorded canvas
  text and the Movies page totals for values, so they still check what the user sees.

## Decisions

**1. One hook, dev-only.** `chartRegistry.ts`:
```ts
export function useChartRegistry(ref: RefObject<ChartJS | null>): void
```
Its body is wrapped in `if (import.meta.env.DEV)` inside a `useEffect`. It reads the title from
`ChartTitleContext`, adds `ref.current` to `window.__charts[title]` (an array, since two charts
could share a title on one page) and removes it in the cleanup. Vite replaces
`import.meta.env.DEV` with `false` in production, and Rolldown drops the dead branch. Only the
empty hook call remains. It lives in its own file, not `chartTitle.ts`, so no `.ts` that
`tsx --test` imports touches `import.meta.env` (undefined under Node).

**2. Global type.** `declare global { interface Window { __charts?: Record<string, ChartJS[]> } }`
in the same file. Tests read it via `page.evaluate`, typed loosely.

**3. Coordinates.** `chartElementPoint`: `page.evaluate` → the first chart under `title`,
`chart.getDatasetMeta(datasetIndex).data[index]`, then `element.tooltipPosition()` (the centre
for bars, arcs, points and matrix cells), plus `canvas.getBoundingClientRect()`. It waits with
`expect.poll` until the chart exists and its `data[index]` has finished animating (`x`/`y`
stable across two frames), because default motion animates bars in. It returns
`{ x, y }` in page space for `page.mouse.click`.

**4. Bundle guard.** A pure `findForbiddenStrings(assets, ['__charts'])` in `bundleChecks.ts`, run by
`check-bundle.ts` over `dist/assets/*.js`, fails the run if any asset contains the string.
It is unit-tested with in-memory assets. Alternative: trust tree-shaking. Rejected: a refactor
that reads the flag differently (e.g. `import.meta.env.MODE`) would silently ship the registry.

**5. Smoke test.** One Dashboard rating-bar test: `chartElementPoint` gives the centre, and
`isPointerAt` there is true. A point just outside the bars is false. The click drills down
with the bar's count. This keeps the cursor contract tested after other tests stop sweeping.

## Risks / Trade-offs

- [Element positions read mid-animation] → The poll waits for two equal frames. Reduced-motion
  tests have no animation anyway.
- [Title collisions] → An array per title. The helper takes the first and fails if there are
  several, unless the test passes `which`.
- [A chart re-created on theme toggle] → react-chartjs-2 keeps one instance per mount, and
  updates don't replace it. A remount re-registers through the effect.
