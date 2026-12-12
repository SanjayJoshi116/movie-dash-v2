## 1. Focus rings

- [x] 1.1 `index.css`: `--focus-ring: var(--accent-text)` declared once in `:root`; the six fixed `#818cf8` outlines and the two `--accent-text` ones use `var(--focus-ring)`
- [x] 1.2 `tests/unit/themeTokens.test.ts`: every `:focus-visible` rule's outline/box-shadow colour is `var(--focus-ring)`; the ring is at least 3:1 on both themes' page background
- [x] 1.3 Mutation check: put one outline back to `#818cf8` and confirm the test names it; revert

## 2. Overrides

- [x] 2.1 Delete the two `.ant-menu-dark` rules
- [x] 2.2 Dark Tabs: `itemColor` and the divider colour in the dark branch of the Tabs tokens (`App.tsx`, values from `tokens.ts`); `itemHoverColor` stays `accentText`; delete the three `[data-theme="dark"] .ant-tabs-*` rules
- [ ] 2.3 Table: `components.Table.rowHoverBg` = `var(--row-hover)`; zebra rule without `!important` (`tr.movie-row-odd:not(:hover) > td` under `.ant-table-wrapper .ant-table-tbody`); check hover, zebra, sorted column and a selected row in both themes
- [x] 2.4 `themeTokens.test.ts`: `!important` only inside the `@supports not (backdrop-filter…)` block

## 3. Tests

- [x] 3.1 e2e (`tests/theme-motion.spec.ts`): hovering an inactive Stats tab in dark theme gives its label the dark accent colour
- [x] 3.2 The a11y scans still pass in both themes

## 4. Records

- [ ] 4.1 CLAUDE.md (antd 6 notes: dark Tabs and Table tokens, `--focus-ring`, the `!important` rule), CHANGELOG, features.txt, IDEAS.md Batch O P1.2/P2.1 ✅ Done
- [x] 4.2 Tag every scenario of this change's delta specs in the test that proves it
- [x] 4.3 `BUG_BACKLOG.md` §6: no new source files expected; add rows for any file this change creates

## 5. Verify

- [x] 5.1 Narrowed runs (wait for the go-ahead): `npx tsx --test tests/unit/themeTokens.test.ts`, `npm run lint` (the `@media` check covers `index.css`), `npm run type-check`, `npm run check:spec-tests`, `npx playwright test --project=chromium tests/theme-motion.spec.ts tests/a11y.spec.ts tests/movies.spec.ts --grep "Theme|hover|scan|Table"`
