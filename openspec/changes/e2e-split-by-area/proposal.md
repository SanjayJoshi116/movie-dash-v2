## Why

`tests/app.spec.ts` is 4,987 lines with 283 tests in 27 describes, and nearly every OpenSpec change
edits it, so changes collide ("rebase whichever lands second") and the "test only what changed" rule
has to find tests by `--grep` on describe names. Parallelism no longer needs a split
(`fullyParallel` since `hermetic-e2e-runs`); reviewability and narrowed runs do. Batches K and L have
landed and no open change touches the file now, so a pure move can't conflict (IDEAS.md Batch M P2.1,
open question settled: split now, before the other Batch M changes add tests).

## What Changes

- `tests/app.spec.ts` is replaced by one spec file per area, each holding whole describes unchanged (all 27 assigned):
  `dashboard.spec.ts` (Dashboard, Dashboard chart data), `movies.spec.ts` (Movies, view/page size, grid view, grid sort),
  `movies-filters.spec.ts` (advanced filters, filter persistence, filters in the address),
  `movies-mutations.spec.ts` (Add & Delete), `movie-drawer.spec.ts` (details drawer, address and
  browsing), `navigation.spec.ts` (Navigation, Mobile), `stats.spec.ts` (Stats page, chart data,
  coverage, film clicks, regrouped tabs, Overview, Explore, scope), `charts.spec.ts` (Chart
  readability, Drill-down consistency), `theme-motion.spec.ts` (Theme,
  Reduced motion), `edge-cases.spec.ts`.
- The in-file helpers move to `tests/canvas.ts` (canvas text recording and pointer probing:
  `recordCanvasText`, `canvasTexts`, `canvasTextX`, `nextFrames`, `isPointerAt`, `findPointer`,
  `pointerRuns`, `clickVerticalBar`, `firstPaintedX`, `tallestBucket`) and, for the few shared
  non-canvas ones (`expectFirstTwoOrdered`, `yearRows`), to `tests/helpers.ts`.
- No test body, name or assertion changes: the same 283 tests, the same describe titles, so
  `--grep "<suite>"` keeps working.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

(none — a file reorganisation; no tested behaviour changes, `skip_specs`)

## Impact

- Tests only: `tests/app.spec.ts` (deleted), ten new `tests/*.spec.ts`, new `tests/canvas.ts`,
  `tests/helpers.ts`.
- Lint rules keyed on `tests/**/*.spec.ts` already cover the new files; Playwright's
  `testMatch: '**/*.spec.ts'` picks them up; `tsconfig.node.json` includes `tests/`.
- Docs that name `app.spec.ts`: CLAUDE.md (stack line, test helpers, chart-test notes), README
  (project tree, e2e section), features.txt, a comment in `tests/helpers.ts`, BUG_BACKLOG §6 row 67.
- Goes first among the Batch M changes: `e2e-silent-failures` and `keyboard-focus-journeys` then add
  tests to the new files.
