## Why

The user-facing and agent docs state wrong things today and cost a manual multi-file edit every release: README says the browser talks only to three API routes, lists only four formula prefixes, cites a 333 kB landing figure (316 kB now), calls the routes `React.lazy`, and its Project Structure tree misses 53 tracked files; test counts are hand-written in about a dozen places across README, CLAUDE.md and features.txt; `features.txt` duplicates README/CLAUDE.md with no reader of its own; CLAUDE.md names `server/server.ts` as the route file and omits `CHANGELOG.md`; the two `docs/` reports read like live documents; two spec Purposes describe the wrong scope (IDEAS "Docs truth" group: README P1.1, P1.3; features.txt P2.4, P3.4; CLAUDE.md P1.1; docs P1.2; specs P2.4).

## What Changes

- README: fix the five stale lines (API routes the client uses, formula prefixes incl. tab and CR, "17 core columns plus optional columns, 30 in all", `retryableLazy()` routes, ~316 kB landing JS); trim Project Structure to directories plus a few key files.
- Test counts are stated once (README Highlights); every other place says "the e2e suite" / "the server tests" / "the unit tests" — README, CLAUDE.md `Stack`, and anything else that repeats them.
- README gains a short "Known limits" section (no field editing; single user, no auth, `dev:lan` for trusted networks only; whole CSV in memory; TMDB is the only import source; other tabs see changes only on refresh or a tab return after a minute).
- `features.txt` is retired: its unique items (engineering guarantees at `:84`, `:95`, `:103`; the TopBar "Download CSV template" button, the refresh spinner, the 404 page, DD-MM-YYYY dates on Dashboard and Top 10) move into README; the file is deleted and the README link removed. **BREAKING** for anyone linking `features.txt` (none known).
- CLAUDE.md: name the real server files (`server/app.ts` wiring, `server/routes/catalogue.ts`, `server/routes/tmdb.ts`) instead of "`server/server.ts` — Express API"; add `CHANGELOG.md` to "Other repo files"; the `docs/` line says the reports are historical.
- `docs/audit-findings-2026-10-08.md` and `docs/review-findings-2026-10-15.md`: a "historical snapshot, don't use line references" banner each; the audit's status line about its six archived groups and the 14 ungrouped findings; the review's `unify-chart-colors` line corrected to "shipped in 0.9.1 (`54e8cdf`), no separate change"; README's matching sentence fixed.
- `openspec/specs/movie-browsing/spec.md` and `server-resilience/spec.md`: rewrite the Purpose lines as product statements (edited in the main specs directly; Purposes aren't deltas).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none: documentation only (`skip_specs: true`); the two Purpose edits go into the main specs directly, no requirement changes -->

## Impact

- `README.md`, `CLAUDE.md`, `features.txt` (deleted), `docs/*.md`, two spec Purpose lines, `CHANGELOG.md` (`[Unreleased]` line).
- Lands before `release-routine-checks` (its README drift test assumes the fixed README) and before `agent-context-slim` (which rewrites CLAUDE.md wholesale; doing the two CLAUDE.md fixes first keeps that diff about structure only).
