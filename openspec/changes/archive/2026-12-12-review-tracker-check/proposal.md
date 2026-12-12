## Why

`BUG_BACKLOG.md` §6 is the per-module review tracker, but a new file only gets a row when someone notices. That is why Batches N and O exist. It is still happening: `src/hooks/useLazyMovieDrawer.tsx` shipped in 0.21.0 with no row. A check that compares the repository's source files with the paths §6 names finds such gaps when they appear, not months later (IDEAS.md Batch N P1.1).

## What Changes

- New pure module `scripts/reviewTracker.ts`: it reads §6's module tables. It takes each row's backticked paths, treats ~~struck~~ ones as retired and allows `*` globs. It compares them with the tracked and untracked-but-not-ignored source files and returns **files with no row** and **rows whose file is gone**. The module is unit-tested like `bundleChecks.ts`.
- New `scripts/check-review-tracker.ts` and `npm run check:review-tracker`. It prints both lists and appends them to `$GITHUB_STEP_SUMMARY` in CI. It always exits 0: a new file legitimately waits for the next review batch, so the check is a warning, never a failure.
- A CI step after `check:spec-tests` runs it.
- Archive convention: an archived change adds §6 rows for the files it created (CLAUDE.md, next to the spec-tag rule), and every new change's task list ends with that step.
- The gap found today gets its row: `src/hooks/useLazyMovieDrawer.tsx`, plus any other gap the first run reports, which is reviewed then.

## Capabilities

### New Capabilities
(none)

### Modified Capabilities
- `dev-quality-gates`: adds a requirement that every source file is tracked for review, and that CI reports untracked files and stale rows without failing.

## Impact

- New: `scripts/reviewTracker.ts`, `scripts/check-review-tracker.ts`, `tests/unit/reviewTracker.test.ts`.
- `package.json` (script), `.github/workflows/ci.yml` (one step), `BUG_BACKLOG.md` §6 (new rows), CLAUDE.md (commands + archive convention), README/features.txt (scripts list), CHANGELOG, IDEAS.md (Batch N P1.1).
- No app or server code changes. No new dependencies: it uses `git ls-files` through `node:child_process` and plain string parsing.
