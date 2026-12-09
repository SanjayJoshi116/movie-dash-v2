## Why

The app ignores the operating system's "reduce motion" setting: antd fades and slides drawers and modals, Chart.js animates every chart on draw and update, Stats Overview counts its numbers up, and cards lift on hover. People who turn the setting on (vestibular disorders, motion sensitivity) get all of it anyway (WCAG 2.3.3, and a long-standing CLAUDE.md note). It also costs the tooling: the a11y helper has to wait for antd's fades before axe can judge contrast, and two README screenshots were captured mid-animation with wrong numbers (IDEAS.md screenshots P1.1).

IDEAS.md Batch D P2.4 (reviewed and revised 2026-12-09).

## What Changes

- When the OS asks for reduced motion, the app turns off antd's component motion, Chart.js animations, the Stats Overview count-up (numbers show their final values at once) and the hover lift's movement; it follows the setting live if the user changes it while the app is open.
- With the setting off, everything looks and moves as today.
- No `@media` rule is added: the app marks the document (`data-motion="reduce"` on `<html>`) and the stylesheet keys off that, so the lint rule against `@media` in `src/**/*.css` stays absolute.
- e2e gains a reduced-motion test; the a11y helper's comment and wait are updated (the wait stays for the default-motion scans).
- Not included: an in-app motion toggle (the OS setting is the one source, like the theme before a choice is saved).

## Capabilities

### New Capabilities
(none)

### Modified Capabilities
- `accessible-ui`: motion follows the OS reduced-motion preference.
- `frontend-performance`: the hover-lift requirement gains its reduced-motion exception.

## Impact

- Client: new `src/hooks/useReducedMotion.ts`; `src/App.tsx` (ConfigProvider `motion` token, `data-motion` sync, Chart.js default); `src/components/StatsTabs/OverviewTab.tsx` (count-up); `src/index.css` (`html[data-motion='reduce']` overrides).
- Tests: `tests/app.spec.ts` (new reduced-motion test), `tests/helpers.ts` (comment), possibly `tests/a11y.spec.ts`.
- Docs: CLAUDE.md (the "no `prefers-reduced-motion` handling" notes in the hover-lift and a11y-helper paragraphs), IDEAS.md Batch D P2.4 and screenshots P1.1.
- No new dependency; a few hundred bytes on landing.
