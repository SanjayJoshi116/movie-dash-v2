## Why

CLAUDE.md lists many "never do X" rules that only a reviewer catches today. Several are purely mechanical and cost one ESLint entry each. Enforcing them keeps the reason next to the check, and saves future sessions re-learning them from a 72 KB guide. None of them fires on today's code (checked 2026-12-08), so turning them on is free.

## What Changes

New lint rules, each failing `npm run lint` with the CLAUDE.md reason as its message:
- `src/`: importing `List` from antd (deprecated in v6, removed in v7; the app uses plain lists).
- `src/`: passing `presetFilters` in `navigate(…)` state outside the drill-down context (use `useDrillDown()`).
- `src/`: `lazy`/`React.lazy` outside `retryableLazy.ts` (a bare lazy import never retries a failed chunk).
- `src/`: `.split(',')` outside `statsHelpers.ts` (use `splitNames()`).
- `server/` (not its tests):
  - `axios.isAxiosError` outside `tmdb.ts` (use `tmdbErrorStatus`);
  - the global `fetch` (outbound calls use axios; undici was TLS-reset by AV/proxy inspection);
  - `console.*`/`logger.*` given a bare `err`/`error`/`e` (log `describeError(err)`: raw axios errors carry the API key).
- e2e specs: string selectors with `nth-child` (use `columnCells`), or the antd-5 class names `.ant-tabs-tabpane` / `.ant-tabs-content-holder` (renamed in antd 6).
- CSS: `npm run lint` also fails on any `@media` rule in `src/` (responsive behaviour goes through `Grid.useBreakpoint()`).
- A unit test lints small code samples through the real config, so a mistyped selector that never fires is caught.

Dropped after checking: a `react-router-dom` ban (not installed, so the import already fails type-check), an antd `message` ban (moved to `bundle-composition-guard`, which sees what actually lands on the landing route), and type-aware promise rules (21 hits, 0 real bugs, 2.5× lint time).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `dev-quality-gates`: adds a requirement that lint enforces the documented mechanical code rules, including the no-`@media` rule.

## Impact

- `eslint.config.mjs`, new `scripts/check-no-media.mjs`, `package.json` (`lint` script), new `tests/unit/lintRules.test.ts`, CLAUDE.md (each rule's paragraph notes it is lint-enforced; Commands → `lint`).
- No app/server behaviour change; no new dependencies.
