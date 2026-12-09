## Why

`check-bundle` only measures sizes, and the landing route has about 68 kB of headroom (332 kB vs the 400 kB gzip budget). A change that pulls `Table`, `Drawer`, `Modal` or `Slider` back onto the Dashboard, the exact regression CLAUDE.md's "don't go back to one `vendor-antd`" rule warns about, could stay under budget and pass CI. The lazy routes have no budget at all (Movies costs 155.6 kB gzip on first visit today, measured 2026-12-08), and the size table is visible only by reading CI logs.

## What Changes

- The build writes a chunk → modules map next to the Vite manifest.
- `check-bundle` also fails when:
  - the landing route's chunks contain a denylisted module: the entry module of antd `table`, `drawer`, `modal`, `slider`, `segmented`, `popconfirm`, `message` or `notification`, or the app's Movies/Stats-only modules (`MovieDrawer`, `AddMovieModal`, `FiltersDrawer`, `MovieTable`, `MovieCardGrid`, the Movies and Stats pages);
  - a named vendor chunk (`vendor-react`, `vendor-charts`, `vendor-antd-core`, `vendor-antd-shell`) is missing;
  - the static-import graph between chunks has a cycle;
  - a lazy route's first-visit cost (its static closure minus what landing already loaded) exceeds its budget: Movies 200 kB, Stats 60 kB, movie drawer 50 kB gzip.
- `check-bundle --list <chunk>` prints the modules in a chunk.
- Under GitHub Actions the size table (landing + routes) is written to the job summary.
- The check moves from plain `.mjs` to TypeScript run by `tsx`, with its pure logic unit-tested on synthetic manifests, so a guard that never fires is caught by a test.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `frontend-performance`: adds requirements that the landing bundle's composition is checked and that lazy routes have first-visit budgets.

## Impact

- `vite.config.ts` (small `generateBundle` plugin writing `dist/.vite/chunks.json`), `scripts/check-bundle.mjs` → `scripts/check-bundle.ts` + `scripts/bundleChecks.ts`, new `tests/unit/bundleChecks.test.ts`, `package.json` (`check:bundle` runs `tsx`), `tsconfig.node.json` and `eslint.config.mjs` (cover `scripts/**/*.ts`), CLAUDE.md (Commands, Chunking).
- No runtime or app code change; no new dependencies.
- `hermetic-e2e-runs` also edits `vite.config.ts` (proxy target only): whichever lands second rebases.
