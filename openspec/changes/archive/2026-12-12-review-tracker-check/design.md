## Context

§6 rows look like `| 77 | \`src/components/Charts/chartHelpers.ts\` (added 0.11.5; …) | N | ☑ | ☑ | ☑ |`. The batch column can contain digits (`I1`, `I2`). Retired rows wrap the path in `~~…~~`. Row 80 names a glob (`tests/unit/*.test.ts`). Some rows name config files outside the source folders (`vite.config.ts`, `.github/workflows/ci.yml`, `public/theme-init.js`, `src/index.css`). A prototype over today's file found one real untracked module (`src/hooks/useLazyMovieDrawer.tsx`) and one helper (`tests/unit/fixtures.ts`).

## Goals / Non-Goals

**Goals:** a cheap, deterministic report; pure logic with unit tests; zero false "gone" rows for config files.

**Non-Goals:** checking review status (CR/SR/Fix ticks), checking that a row's batch exists, editing the backlog automatically.

## Decisions

- **Inputs are passed in.** `findTrackerGaps(backlog, files)` takes the backlog text and every tracked or new-but-not-ignored file; it picks the source set itself (`isSourceFile`) and checks "gone" against the full list. The CLI gathers them with `git ls-files --cached --others --exclude-standard`. Unit tests build fixtures from strings. Like `bundleChecks.ts`, no I/O is in the module.
- **Source set:** `src/**`, `server/**`, `scripts/**`, `tests/**` files ending `.ts`, `.tsx`, `.mjs`, `.js`. Excluded: `server/dist`, `tests/**/fixtures/**` data, `*.tmp.*` and `.d.ts`. Config files are not required to have rows, but a row naming one is checked against the full list, so it is never reported as gone while it exists.
- **Row parsing:** every line in the `## 6.` section matching `| <n> | <module> | <batch> |`. All backticked tokens that look like paths (contain `/` or a known extension) are collected. Text inside `~~…~~` marks a retired path. `*` becomes a single-segment wildcard. Paths quoted in a row's description, such as "replaced by `scripts/check-bundle.ts`", count as named, which is what a reader expects.
- **A helper file can have a row too:** `tests/unit/fixtures.ts` gets one, rather than an exclusion list in code, so the tracker stays the single list.
- **Warning only:** exit code 0 always. CI shows it in the step summary, as `check:bundle` does. Alternative considered: fail CI. Rejected (user choice 2026-12-12): a new file waits for its review batch.
- **Archive convention lives in CLAUDE.md:** the `/opsx:archive` command files are under the gitignored `.claude/`, so the rule is written beside "every new change's task list ends with tagging its scenarios".

## Risks / Trade-offs

- [A row's prose mentions an unrelated path] → It counts as named, which can hide a gap. Acceptable: rows mention only their own module's files today, and the gone-list catches typos.
- [Backlog format drifts] → The parser expects the existing table shape. A unit test runs on a copy of today's row forms (plain, retired, glob, digits in the batch).
