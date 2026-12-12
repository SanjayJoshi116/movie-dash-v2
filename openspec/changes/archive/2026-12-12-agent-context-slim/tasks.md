## 1. Baseline

- [x] 1.1 Record CLAUDE.md size (bytes, lines over 1,000 chars); extract the rule list (imperative sentences) into `openspec/changes/agent-context-slim/rules-before.txt`

## 2. History out

- [x] 2.1 Remove B-IDs, dates, archive/batch lists and before/after figures from CLAUDE.md, keeping one reason per rule; move anything not already in CHANGELOG/BUG_BACKLOG there
- [x] 2.2 Break the longest bullets into short paragraphs under headings; re-measure

## 3. Hard rules

- [x] 3.1 Add the hard-rules block at the top (one line each, reason after a dash)

## 4. Split

- [x] 4.1 Create `server/CLAUDE.md`, `src/CLAUDE.md`, `src/components/Charts/CLAUDE.md`, `tests/CLAUDE.md` and move each section; root keeps stack, commands, hard rules, data, CI, cross-folder gotchas and a map
- [x] 4.2 Check every line of `rules-before.txt` appears in one new file; re-measure the root (target ≤ ~150 short lines)

## 5. BUG_BACKLOG and IDEAS

- [x] 5.1 Replace BUG_BACKLOG's header paragraph and §0 with the status block; move the history paragraph to CHANGELOG; run `npm run check:review-tracker` (§6 still parses)
- [x] 5.2 Move IDEAS.md's `# ✅ Done` part unchanged to `docs/ideas-done.md`; add the pointer in IDEAS.md; fix references that point at Done batches in IDEAS.md (grep CLAUDE.md, BUG_BACKLOG, CHANGELOG)

## 6. Wrap up

- [x] 6.1 CHANGELOG `[Unreleased]` line with the before/after size; delete `rules-before.txt` at archive
