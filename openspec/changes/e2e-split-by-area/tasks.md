## 1. Baseline

- [ ] 1.1 Save `npx playwright test --list --project=chromium` (sorted titles) as the before list (scratch file, not committed)

## 2. Move

- [ ] 2.1 New `tests/canvas.ts` with the canvas/pointer helpers (`recordCanvasText`, `canvasTexts`, `canvasTextX`, `nextFrames`, `isPointerAt`, `findPointer`, `pointerRuns`, `clickVerticalBar`, `firstPaintedX`, `tallestBucket`), exported, bodies unchanged
- [ ] 2.2 `expectFirstTwoOrdered` and `yearRows` into `tests/helpers.ts`; update its comment that names `app.spec.ts`
- [ ] 2.3 Create the ten area files from proposal.md, moving whole describes unchanged; each imports `test`/`expect` from `./helpers` and only what it uses
- [ ] 2.4 Delete `tests/app.spec.ts`

## 3. Check

- [ ] 3.1 `npx eslint tests/` and `npm run type-check` clean (no unused or missing imports)
- [ ] 3.2 After list equals the before list (283 tests, same titles)

## 4. Docs

- [ ] 4.1 CLAUDE.md (stack line: the ten files and their describes; helper notes that say "in `tests/app.spec.ts`" → `tests/canvas.ts`), README (project tree, e2e section), features.txt, BUG_BACKLOG §6 row 67, `IDEAS.md` Batch M P2.1 ✅ Done, CHANGELOG

## 5. Verify

- [ ] 5.1 Narrowed runs (wait for the go-ahead): `npx eslint tests/`, `npm run type-check`, `npx playwright test --list`; one moved file run in full (`npx playwright test tests/stats.spec.ts`) since every body is unchanged
