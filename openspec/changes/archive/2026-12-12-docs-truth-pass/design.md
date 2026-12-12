## Context

Every release edits README, features.txt, CLAUDE.md and CHANGELOG by hand; the copies disagree (landing JS 333 vs 316 kB). The README tree lists files one by one and rots fastest. Counts sit at README `:11, :110, :287, :289, :296, :386, :444, :452`, CLAUDE.md `:8`, features.txt `:118/:121/:122` (line numbers as of 2026-12-12; re-grep for digits followed by "tests" before editing).

## Goals / Non-Goals

**Goals:** every stated fact true today; fewer places that need a release-time edit.

**Non-Goals:** the CLAUDE.md restructure (`agent-context-slim`); a test that checks the docs (`release-routine-checks`); new screenshots (`screenshot-script`); re-verifying the 14 ungrouped audit findings one by one (dropped in triage).

## Decisions

- **Counts once, in README Highlights.** One place to bump; the drift test in `release-routine-checks` deliberately doesn't check counts. Alternative — generate counts by script — adds tooling for a number that changes each release anyway.
- **Tree = folders + key files.** `src/{pages,components,components/Charts,components/StatsTabs,contexts,hooks,utils,theme,types}`, `server/{routes,__tests__}`, `scripts/`, `tests/{unit}` with one line each, plus entry files (`App.tsx`, `main.tsx`, `server/app.ts`, `server/catalogueStore.ts`).
- **Retire, don't rewrite, features.txt** (IDEAS recommends it): README covers the user view, CLAUDE.md the engineering view.
- **Purposes edited in place**: `movie-browsing` → what a user can do on the Movies page (search, filters, sort, views, drawer, export, add, delete, state kept across visits); `server-resilience` → two plain sentences (credentials never reach logs; the process stays up on bad input or failures).

## Risks / Trade-offs

- [The uncommitted working-copy edits to README/CLAUDE.md/IDEAS/BUG_BACKLOG conflict] → build on the working copy as it stands; don't revert anything not part of this change.
- [A unique fact in features.txt is lost] → diff its lines against README/CLAUDE.md before deleting; list the moved items in the CHANGELOG line.
