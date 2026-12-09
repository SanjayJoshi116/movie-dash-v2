## 1. Module map

- [x] 1.1 Add an inline `apply: 'build'` plugin to `vite.config.ts` writing `dist/.vite/chunks.json` (`{ [fileName]: { name, moduleIds } }`, repo-relative `/` ids)
- [x] 1.2 `npm run build` and confirm the file lists the four vendor chunks with their modules; confirm `/.vite/chunks.json` isn't served by `server:prod`

## 2. Check logic (pure, tested)

- [x] 2.1 `scripts/bundleChecks.ts`: `landingFiles`, `routeCosts`, `findCycles`, `denylistHits`, `missingChunks`, `unmatchedPatterns`, `summaryMarkdown`; denylist, required chunk names and route budgets as commented constants
- [x] 2.2 `tests/unit/bundleChecks.test.ts` on synthetic manifests: a landing hit on `antd/es/table/index.js` fails while `antd/es/table/TableMeasureRowContext.js` doesn't; a missing vendor chunk; a two-chunk cycle reported once; route cost excludes landing files and counts shared chunks; a budgeted key missing from the manifest fails; summary markdown shape
- [x] 2.3 Add `scripts` to `tsconfig.node.json` `include` and `scripts/**/*.ts` to the Node block in `eslint.config.mjs`

## 3. CLI

- [x] 3.1 Move `scripts/check-bundle.mjs` to `scripts/check-bundle.ts` (same size checks and output), add the composition checks, the route table/budgets, unmatched-pattern warnings, `GITHUB_STEP_SUMMARY` output and `--list <name>`
- [x] 3.2 `package.json`: `"check:bundle": "tsx scripts/check-bundle.ts"`
- [x] 3.3 `npm run build && npm run check:bundle` passes; `--list vendor-antd-shell` prints modules
- [x] 3.4 Negative check with a throwaway edit (import `Table` in `Dashboard.tsx`, not committed): check fails naming `antd/es/table/index.js`; revert

## 4. Docs

- [x] 4.1 CLAUDE.md: `check:bundle` command text (composition, route budgets, `--list`, summary, tsx) and the Chunking section's "`check:bundle` guards this config"
- [x] 4.2 CI step name in `ci.yml` mentions composition + route budgets
- [x] 4.3 `IDEAS.md` Batch C: mark P1.2 and P2.2 as this change
- [x] 4.4 `npm run lint`, `npm run type-check`, `npm run test:unit`, green CI
