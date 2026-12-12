## Why

`CLAUDE.md` is loaded into every Claude Code session: about 150 KB (~37k tokens), 38 lines over 1,000 characters, and each bullet mixes the rule an agent needs with history (B-IDs, archive dates, before/after numbers) that belongs in CHANGELOG/BUG_BACKLOG. The rules that protect the user's only catalogue copy and the API's security are buried mid-paragraph. `IDEAS.md` (~250 KB) and `BUG_BACKLOG.md`'s five-week-old header and stale §0 (Python/ruff rows, 56 unit tests) cost the same way when an agent opens them (IDEAS "Agent context" group: CLAUDE.md P1.4 → P1.3 → P1.2; BUG_BACKLOG P1.2; IDEAS P2.1).

## What Changes

- **History out (CLAUDE.md P1.4, first):** every rule keeps a one-line reason; B-IDs, dates, archive lists, batch histories and before/after figures are removed (they are already in CHANGELOG/BUG_BACKLOG; anything that isn't is moved there). The longest bullets become short paragraphs under headings. Target 30–40 % shorter with no rule lost.
- **Hard rules block (P1.3):** a short list at the top, one line each with a reason after a dash — catalogue writes only through the server queue; e2e mocks every write (with `E2E_CSV` the copy is real data); don't widen `HOST`/CORS defaults; never log raw axios errors (`describeError()`); register new chart types/plugins in `main.tsx`; `grep -n uFEFF` after editing `catalogueStore.ts` or the server test helpers; the narrowed-tests rule.
- **Split by folder (P1.2, after the two above):** root `CLAUDE.md` (≤ ~150 short lines: stack, commands, hard rules, a map) plus `server/CLAUDE.md`, `src/CLAUDE.md`, `src/components/Charts/CLAUDE.md`, `tests/CLAUDE.md`, which Claude Code loads when it works on files there. Re-measure root size before and after.
- **BUG_BACKLOG header and §0 (P1.2):** replace the history paragraph and §0 with a short status block (open count by severity, last sweep date, the checks to run, last full green run: date/version/commit); move the history paragraph to CHANGELOG.
- **IDEAS archive (P2.1):** move the "✅ Done" batches unchanged to `docs/ideas-done.md` (so "Batch A P2.3" references still resolve there); `IDEAS.md` keeps the index, open sections and coverage tables, with a pointer.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none: agent and project documentation only (`skip_specs: true`) -->

## Impact

- `CLAUDE.md` (rewritten), new `server/CLAUDE.md`, `src/CLAUDE.md`, `src/components/Charts/CLAUDE.md`, `tests/CLAUDE.md`; `BUG_BACKLOG.md` header/§0 (§6 untouched: `check:review-tracker` parses it); `IDEAS.md`, new `docs/ideas-done.md`; `CHANGELOG.md`.
- After `docs-truth-pass` (fixes the wrong facts first) and `release-routine-checks` (adds the skill line and tests the new CLAUDE.md should mention). Other changes in flight that edit CLAUDE.md rebase onto it.
