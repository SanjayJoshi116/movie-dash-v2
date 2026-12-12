## Context

Claude Code loads the root `CLAUDE.md` every session and a subdirectory's `CLAUDE.md` when it reads or edits files in that folder. Code references CLAUDE.md only in comments (`scripts/`, `tests/`, `server/`), so moving text breaks no tool; `scripts/reviewTracker.ts` parses `BUG_BACKLOG.md` §6 and must keep working.

## Goals / Non-Goals

**Goals:** a root file an agent reads in full; folder notes loaded only when relevant; no rule lost; history in the history files.

**Non-Goals:** changing any rule's content; renaming B-IDs or §6; shortening CHANGELOG; rewriting the archived idea batches.

## Decisions

- **Order: history out → hard rules → split.** Splitting first would copy the history into four files. Measure after each step (`wc -c`, lines over 1,000 chars).
- **Folder map** (from the IDEAS table): `server/` — op queue, reload-if-changed, store, routes, hardening, TMDB client, production serving, CSP, host check, bootstrap; `src/` — contexts, chunking/bundle, antd 6 notes, theme/tokens, a11y conventions, filters/sort/address, Stats/drill-downs; `src/components/Charts/` — wrappers, `useLatest`, click handlers, registry, palette, registration; `tests/` — e2e guard, console guard, helpers list, a11y scans, WebKit, lint bans, port routine, unit-test conventions. Root keeps Stack, Commands (short), Hard rules, Data, CI summary, Known gotchas that cross folders, and the map. Server-test helpers (`server/__tests__`) live under `server/`, so their notes go in `server/CLAUDE.md`.
- **No-loss check:** before deleting the old file, list every distinct rule (imperatives: "don't", "never", "always", "must", "use X not Y") with a script over the old text and confirm each appears in one of the new files; keep the list in the change folder until archive.
- **IDEAS split by a single cut** at the `# ✅ Done` heading, content byte-identical in the new file.

## Risks / Trade-offs

- [A rule dropped with its history] → the no-loss rule list above, reviewed before commit.
- [Folder notes not loaded when needed (e.g. a server rule while editing `src/`)] → cross-folder rules stay in root (hard rules, CSV format, shared types).
- [Concurrent changes editing the old CLAUDE.md] → land this when no other change is open, or rebase them by section.
