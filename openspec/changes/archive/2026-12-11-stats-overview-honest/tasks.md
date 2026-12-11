## 1. Figures

- [x] 1.1 Check `stats-explore-tab` is in (`useOpenMovie`, the Stats drawer host); implement it first otherwise
- [x] 1.2 Pure `overviewFigures(movies)` (nullable runtime figures, longest/shortest film lists, earliest/latest) with unit tests: no known runtime → nulls; ties; fractional runtimes floored (via `movieNumbers`)

## 2. Overview tab

- [x] 2.1 `src/components/StatsTabs/OverviewTab.tsx`: remove the count-up (state, intervals, refs, effect, `useReducedMotion`); render `overviewFigures` directly; delete `StatsCounters` from `src/types/movie.ts`
- [x] 2.2 "Total runtime" card with Minutes / Hours / Days / Years; runtime values `null` → "—"
- [x] 2.3 `MetricGroupCard` optional `action`: value as `.metric-value-button` (index.css reset) named "<label>, <value>"; wire Longest/Shortest (drawer or runtime drill-down) and Earliest/Latest (year drill-down)

## 3. Tests and docs

- [x] 3.1 `tests/app.spec.ts`: "Overview tab shows stat cards and charts" updated for the new labels; new: numbers final on first paint without reduced motion (no change after a short poll); a scope change shows the new value directly; all-unknown runtimes show "—"; Longest Runtime opens the drawer; a shared shortest runtime opens Movies with those films; Earliest Release opens that year within the scope
- [x] 3.2 `tests/a11y.spec.ts`: Stats Overview scans still pass with value buttons (both themes)
- [x] 3.3 CLAUDE.md (Reduced motion paragraph: no Overview count-up; StrictMode gotcha example), README / features.txt (Overview), `IDEAS.md` Batch I1 P1.3 / P2.5 marked done, CHANGELOG
- [x] 3.4 Narrowed runs (wait for the go-ahead) — done 2026-12-11 (unit 115/115, server routes 32/32, lint + type-check + build + `check:bundle` OK, e2e 181 + 15 Chromium incl. the Stats a11y scans; failures were test bugs B292 or load flakes that passed alone): the new unit test file, `npx eslint` on the changed files, `npm run type-check`, `npx playwright test --grep "Stats Page|Reduced motion|Overview"`, `npx playwright test tests/a11y.spec.ts --grep "stats-overview"`
