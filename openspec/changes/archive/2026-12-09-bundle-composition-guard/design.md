## Context

Spike 2026-12-08 (temporary config, not committed):
- Rolldown's output chunks expose `moduleIds` in `generateBundle`, like Rollup's.
- Landing = `index`, `rolldown-runtime`, `vendor-react`, `vendor-charts`, `vendor-antd-shell`, `vendor-antd-core`: 332.1 kB gzip.
- Landing legitimately holds a few *internal* modules of Movies-only components: `antd/es/table/TableMeasureRowContext.js` (shell) and `antd/es/modal/locale.js` (core). It also holds `chartjs-chart-matrix`, because the `vendor-charts` group claims it on purpose. So the denylist matches only each component's `…/index.js` entry, and matrix isn't on it.
- No module appears in two chunks (Rolldown assigns each module to exactly one), so a duplicate check would test Rolldown, not this config.
- Dynamic entries: `src/pages/Movies.tsx`, `src/pages/Stats.tsx`, `src/components/MovieDrawer.tsx`. First-visit cost: Movies 155.6, Stats 43.0, drawer 33.7 kB gzip.

## Goals / Non-Goals

**Goals:** turn the `vite.config.ts` chunking comments into failing checks, budget lazy routes, show sizes in CI.

**Non-Goals:**
- A growth ratchet. Dropped in the Batch C review: it would force a baseline bump in most feature PRs.
- Deriving `ANTD_EVERY_ROUTE`. Dropped: the costly direction lands on the denylist.
- A CI HTML report artifact (`--list` covers it).
- Changing any chunking.

## Decisions

1. **Module map via a tiny inline plugin in `vite.config.ts`.** It runs only for `vite build` (`apply: 'build'`). Its `generateBundle` writes `dist/.vite/chunks.json`: `{ [fileName]: { name, moduleIds } }`, ids made relative to the repo root with `/` separators so the file is stable across machines. *Alternative:* parsing sourcemaps (needs maps on, slower), or Rolldown's visualiser (an extra dependency for a few lines of data).
2. **TypeScript + `tsx`, logic split for tests.**
   - `scripts/bundleChecks.ts` exports pure functions over plain objects: `landingFiles(manifest)`, `routeCosts(manifest, sizes)`, `findCycles(manifest)`, `denylistHits(chunks, landing, patterns)`, `missingChunks(chunks, names)`, `summaryMarkdown(rows)`.
   - `scripts/check-bundle.ts` does the I/O (read files, gzip, print, exit code).
   - `check:bundle` becomes `tsx scripts/check-bundle.ts`. `tsx` is already a devDependency, and Node 22's own type stripping isn't on by default on every 22.x.
   - `tsconfig.node.json` gains `scripts`, and ESLint's Node block gains `scripts/**/*.ts`.
   - *Alternative:* keep `.mjs` and test it through `allowJs`/`checkJs`. That would turn on JS checking for the whole node project; TS is simpler.
3. **The denylist and budgets are constants in `bundleChecks.ts`**, each pattern with a one-line reason. Patterns use `[\\/]` like `vite.config.ts`:
   - antd: `node_modules/antd/es/(table|drawer|modal|slider|segmented|popconfirm|message|notification)/index.js`
   - app: `src/components/(MovieDrawer|AddMovieModal|FiltersDrawer|MovieTable|MovieCardGrid).tsx`, `src/pages/(Movies|Stats).tsx`

   Budgets are keyed by manifest source key (`src/pages/Movies.tsx` → 200, `src/pages/Stats.tsx` → 60, `src/components/MovieDrawer.tsx` → 50, gzip kB). A dynamic entry with no budget is printed but not enforced. A budgeted key missing from the manifest fails, so a rename can't silently disable a budget.
4. **Route cost** = gzip sum of the dynamic entry's static closure (`file` + recursive `imports`) minus landing files. Shared chunks count toward every route that needs them, which is the honest first-visit cost.
5. **Cycles** come from the manifest's `imports` only: a DFS over chunk files, each cycle reported once.
6. **Job summary:** if `GITHUB_STEP_SUMMARY` is set, append a markdown table. The terminal table is unchanged plus a route section.
7. **`--list <name>`** matches a chunk by its `name` (e.g. `vendor-antd-shell`) or file-name prefix, prints sorted module ids and exits 0 without running the checks.

## Risks / Trade-offs

- [Denylist goes stale when a component moves to another route] → each pattern has a reason, and a pattern that matches *no module in any chunk* is reported as a warning, so a renamed file gets noticed.
- [Budgets too tight, so normal feature work trips them] → about 25–40% headroom over today; raising one is a one-line, reviewed change.
- [`chunks.json` grows `dist/`] → a few tens of kB, under `.vite/`, which the server doesn't serve (`express.static` with dotfiles ignored).
