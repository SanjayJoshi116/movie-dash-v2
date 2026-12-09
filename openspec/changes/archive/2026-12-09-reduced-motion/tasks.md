## 1. Preference

- [x] 1.1 `src/hooks/useReducedMotion.ts` (`useSyncExternalStore` over the `prefers-reduced-motion: reduce` media query; `false` without `matchMedia`)
- [x] 1.2 `App.tsx`: ConfigProvider `token.motion = !reduced`; effect syncing `data-motion="reduce"` on `<html>` and `ChartJS.defaults.animation` (restore the captured original when off)

## 2. App animations

- [x] 2.1 `OverviewTab.tsx`: with reduced motion, set final counter values and start no intervals (keep the StrictMode ref reset in cleanup)
- [x] 2.2 `index.css`: `html[data-motion='reduce']` overrides for `.lift-on-hover` (no transform, border/shadow fade kept); no `@media`

## 3. Tests

- [x] 3.1 e2e with `reducedMotion: 'reduce'`: `data-motion` attribute set; Overview shows final values at once; drawer open leaves no running finite animation; hovering a grid card doesn't transform it
- [x] 3.2 e2e without the preference: the existing hover-lift and count-up behaviour is unchanged (existing tests still pass)
- [x] 3.3 `tests/helpers.ts`: update `expectNoA11yViolations`'s comment (the app now honours the preference; the scans run with default motion, so the wait stays)

## 4. Docs and verification

- [x] 4.1 CLAUDE.md: hover-lift paragraph and a11y-helper note (reduced motion now honoured, `data-motion` attribute, no `@media`); IDEAS.md Batch D P2.4 and screenshots P1.1 status
- [x] 4.2 `npm run lint`, `npm run type-check`, `npm run test:e2e` (when the user allows test runs)
