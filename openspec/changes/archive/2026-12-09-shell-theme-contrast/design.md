## Context

See proposal.md for the two bugs. Relevant current state:

- `main.tsx` wraps `<App />` in the shared `ErrorBoundary` with `onReset` = reload. That boundary renders antd `Result`/`Button`, and at that level there is no `ConfigProvider`, so antd uses its light default tokens.
- `index.css` is imported by `main.tsx` before `App`, so its variables (`--text-primary`, `--export-bg`, `--accent-text`, …) are available to anything `main.tsx` renders. `theme-init.js` has already set `data-theme` before first paint.
- Colours live in `App.tsx` (ConfigProvider tokens, `accentText`, Menu tokens), `Sidebar.tsx` (`ACCENT`), `TopBar.tsx` (badge rgba + hex), `index.css` (variables per theme) and `index.html` (inline pre-paint `<style>`).
- `tests/unit/` runs on `node:test` with no DOM. It can read files as text.

## Goals / Non-Goals

**Goals:** a crash view that can't depend on what crashed; one place to change a shell colour; a contrast check that doesn't depend on axe resolving translucent backgrounds.

**Non-Goals:** migrating page-level accent hexes (stat cards, Overview counters, MovieDrawer, TopNExplorer, chart colours — those stay with `chartTheme.ts` and their IDEAS sections); antd `cssVar` mode; reduced motion (`reduced-motion` change).

## Decisions

1. **The outer boundary gets a plain-HTML fallback, not a minimal `ConfigProvider`.** The crash may be in antd or ThemeContext, so the fallback must not need them. A separate `AppCrashBoundary` (chosen on the 2026-12-09 `/simplify` pass over a `plain` prop on `ErrorBoundary`, which forced special cases into the route boundary's retry logic): it renders a `<div role="alert">` with an `<h1>` "Something went wrong", the message, and a native `<button>` "Reload page", styled by `.app-crash*` classes in `index.css` from the theme variables. The route boundary keeps antd `Result` (it is inside the ConfigProvider and themed correctly).
   - Alternative rejected: reading `data-theme` and wrapping `Result` in a `ConfigProvider` — still crashes if antd is the problem.
2. **Chunk-load wording and button order.** Message: "Couldn't load this page. The app may have been updated, or the connection was lost. Reload the page to continue." For a `ChunkLoadError`, "Reload page" becomes `type="primary"` and comes first; "Try Again" stays (it does help when the network blipped). The e2e test at `tests/app.spec.ts` (chunk-load) checks for "Couldn't load this page." — the prefix is kept, so only its button-order expectation (if any) changes.
3. **`src/theme/tokens.ts`** exports `THEME = { dark: {...}, light: {...} }` with named colours (`bgBase`, `bgContainer`, `bgElevated`, `accent`, `accentText`, `error`, `textPlaceholder`, `textDescription`, `textPrimary`, `exportBg`) and the badge tint as an alpha of `accent` via the existing `withAlpha`. `App.tsx`'s ConfigProvider, `Sidebar`'s `ACCENT` and `TopBar` read from it; the TopBar count uses `var(--accent-text)` for its text (so it follows the CSS theme switch with no re-render dependence) and the token for the tint.
   - Alternative rejected: generating `index.css` variables from TS at build time — adds a build step for ~12 values; a drift test is enough.
4. **Drift test** (`tests/unit/themeTokens.test.ts`): reads `src/index.css` and `index.html` as text, extracts `--export-bg`, `--accent-text`, `--text-primary` per theme block (`:root` = dark, `[data-theme="light"]`) and the two `html` backgrounds, and asserts equality with `THEME`. It also computes WCAG contrast (a small pure helper in the test, or in `src/utils/` if a second user appears) for: `accentText` on `exportBg`, `accentText` on the badge colour composited over the light glass, and `textPrimary` on `exportBg`, each ≥ 4.5:1.
5. **B-IDs.** Log the outer-view contrast and the badge contrast as the next two B-IDs (B243, B244 at the time of writing) in `BUG_BACKLOG.md` §3, both fixed by this change.

## Risks / Trade-offs

- [The test's CSS parsing is regex-based and could miss a reformatted variable] → It fails loudly when a variable it expects isn't found, so a reformat breaks the test rather than silently passing.
- [A crash before `index.css` loads (e.g. the CSS chunk fails) leaves the plain view unstyled] → It is still black-on-white or the browser default, which is readable; `index.html`'s inline `color-scheme` also gives the native button and text matching colours.
- [The outer view can't be exercised by e2e without a crash hook] → Checked by hand once in both themes (temporary throw in `App`), as IDEAS.md D P1.1 decided; the drift test covers the colours it uses.
