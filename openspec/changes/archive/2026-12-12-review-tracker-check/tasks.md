## 1. Check

- [x] 1.1 `scripts/reviewTracker.ts`: `parseTrackerRows(backlog)` (own/named/retired paths, globs), `isSourceFile` and `findTrackerGaps(backlog, files)` → `{ untracked, gone }`, sorted; `trackerSummaryMarkdown`
- [x] 1.2 `scripts/check-review-tracker.ts`: gather files with `git ls-files --cached --others --exclude-standard`, filter the source set, print both lists (or "Review tracker OK"), append a markdown section to `$GITHUB_STEP_SUMMARY`, always exit 0
- [x] 1.3 `package.json`: `check:review-tracker`; `.github/workflows/ci.yml`: a step after `check:spec-tests`
- [x] 1.4 `tests/unit/reviewTracker.test.ts`: plain, retired, glob, digit-batch and multi-path rows; untracked file; gone row; config path not reported gone while it exists

## 2. Backlog

- [x] 2.1 Run the check; add §6 rows for every untracked file it reports (`src/hooks/useLazyMovieDrawer.tsx`, `tests/unit/fixtures.ts`, any other), each in the batch that matches its origin, CR/SR/Fix ☐ unless already reviewed; fix or strike any gone row

## 3. Records

- [x] 3.1 CLAUDE.md: the command (beside `check:spec-tests`) and the archive convention (an archived change adds §6 rows for its new files; every new change's task list ends with it); README scripts table, features.txt, IDEAS.md Batch N P1.1 ✅ Done, CHANGELOG
- [x] 3.2 Tag the three scenarios with `// spec: dev-quality-gates | <Scenario>` in `tests/unit/reviewTracker.test.ts`

## 4. Verify

- [x] 4.1 Narrowed runs (wait for the go-ahead): `npx tsx --test tests/unit/reviewTracker.test.ts`, `npm run check:review-tracker` (after 2.1: no untracked files), `npx eslint scripts/reviewTracker.ts scripts/check-review-tracker.ts tests/unit/reviewTracker.test.ts`, `npm run type-check`, `npm run check:spec-tests`
