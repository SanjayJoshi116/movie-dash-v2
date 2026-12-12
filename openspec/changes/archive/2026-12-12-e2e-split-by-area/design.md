## Context

`tests/app.spec.ts` has imports and helpers at the top (lines 1–105: `expectFirstTwoOrdered`,
`recordCanvasText`, `canvasTexts`, `canvasTextX`, `yearRows`), 27 top-level `test.describe` blocks,
and a second helper block near the end (from line ~4644: `tallestBucket`, `nextFrames`,
`isPointerAt`, `clickVerticalBar`, `firstPaintedX`, `findPointer`, `pointerRuns`) used by the
Dashboard, Stats and drill-down describes. Shared helpers already live in `tests/helpers.ts`.

## Goals / Non-Goals

**Goals:** a mechanical move that a reviewer can verify by counts; narrowed runs by file.

**Non-Goals:** rewriting, renaming or deduplicating tests; page objects (dropped on review);
changing describe titles (they are the `--grep` handles); changing Playwright config.

## Decisions

1. **Group by area, keep whole describes.** A describe is never split across files, so `--grep
   "<describe>"` and the describe → file map stay simple. The grouping in proposal.md follows what a
   change usually touches together (e.g. the Stats tab describes in one file).
2. **Canvas helpers get their own module.** They are a coherent set (record `fillText`, probe the
   pointer cursor) used only by chart tests; `tests/helpers.ts` (485 lines) stays the general
   fixture/selector module. *Alternative:* everything into `helpers.ts` — rejected, it would pass
   700 lines and mix concerns.
3. **Each file imports only what it uses.** `unused-imports` lint fails otherwise, which doubles as a
   check that nothing was left behind.
4. **Verification by counts, not by eye.** Before and after: `npx playwright test --list` gives 283
   Chromium tests (plus the a11y 32 and WebKit 1, unchanged), and the sorted list of
   `describe › test` titles is identical (`--list` output diffed).

## Risks / Trade-offs

- [A helper closes over module state (e.g. a `let` shared between describes)] → none found in the
  read; the move keeps any such state with its only describe, and type-check + lint catch a missing
  binding.
- [Another change edits `app.spec.ts` in flight] → none open now; land this before the other Batch M
  changes.
