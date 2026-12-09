## Context

- Animations today: antd component motion (CSS-in-JS, controlled by the `motion` token), Chart.js defaults (only `MatrixChart` sets `animation: { duration: 0 }`), `OverviewTab`'s `setInterval` count-up (ref-gated, StrictMode-aware), and `.lift-on-hover`'s `transform` transition in `index.css`.
- `scripts/check-no-media.mjs` fails `npm run lint` on any `@media` in `src/**/*.css`; layout is `Grid.useBreakpoint()`-only.
- `ThemeContext` already follows a media query (`prefers-color-scheme`) live with a `matchMedia` listener, and the `react-hooks/set-state-in-effect` rule forbids syncing it into state from an effect.
- `tests/helpers.ts` `expectNoA11yViolations` polls `document.getAnimations()` until no finite animation runs.

## Goals / Non-Goals

**Goals:** one source for the preference; every app animation keyed off it; no `@media` exception; live updates.

**Non-Goals:** an in-app toggle; stopping indeterminate spinners (`Spin`, `Skeleton active`) — they signal activity, and WCAG allows them; changing the default-motion look.

## Decisions

1. **`useReducedMotion()`** (`src/hooks/useReducedMotion.ts`) uses `useSyncExternalStore` over `matchMedia('(prefers-reduced-motion: reduce)')` (subscribe = its `change` event; server/fallback snapshot `false`; a missing `matchMedia` counts as `false`). No state-in-effect.
   - Alternative rejected: a context provider — one hook read by `App` and `OverviewTab` is enough.
2. **App wiring** (`AppContent`): `reduced` → `ConfigProvider theme.token.motion = !reduced`; a `useEffect` on `reduced` sets/removes `data-motion="reduce"` on `document.documentElement` and sets `ChartJS.defaults.animation` to `false` or back to its original value (captured once at module load). Writing the DOM attribute and a library global is an external-system sync, so an effect is the right tool.
   - Charts mounted before a live change keep their animation config until their next creation; new charts and updates of options built afterwards follow. Acceptable: the spec's live scenario is about drawers, modals and hover, and the next page visit recreates the charts.
3. **CSS without `@media`:** `html[data-motion='reduce'] .ant-card.lift-on-hover { transition-property: box-shadow, border-color; }` and `html[data-motion='reduce'] .ant-card.lift-on-hover:hover { transform: none; }` — the shadow/border fade stays as the hover cue. Selector specificity must beat the existing `.ant-card.lift-on-hover:hover` rule (it does: one extra attribute selector plus a type selector).
4. **Overview count-up:** when `reduced`, the effect sets the counters to their final values and starts no intervals; the cleanup still resets the ref per the StrictMode rule in CLAUDE.md.
5. **Tests:** a new e2e test with `test.use({ reducedMotion: 'reduce' })` (Playwright emulation): `<html data-motion="reduce">`, Overview's Total Movies shows the final value immediately (`toHaveText` without polling through intermediate values), opening the drawer leaves `document.getAnimations()` with no running finite animation right after it is visible. The a11y helper keeps its wait (the a11y scans use default motion); only its comment changes.

## Risks / Trade-offs

- [antd's `motion: false` also stops some feedback animations (wave effect, Switch knob slide)] → Intended under reduced motion.
- [Emulated `reducedMotion` in Playwright vs a real OS setting] → Both go through the same media query; WebKit and Chromium support the emulation.
- [Chart.js global default touched at runtime] → Restored to the captured original when the preference is turned off; `MatrixChart`'s own `duration: 0` is unaffected.
