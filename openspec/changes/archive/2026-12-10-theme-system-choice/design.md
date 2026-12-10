## Context

`ThemeContext` holds `choice: 'dark' | 'light' | null` (saved in `localStorage` under `movieDash_theme` only from `toggleTheme`) and `osDark` (a `matchMedia` listener while `choice` is null); `isDark = choice ? choice === 'dark' : osDark`. `public/theme-init.js` (blocking, pre-paint, a file because the CSP is `script-src 'self'`) repeats the rule in ES5. TopBar's single button toggles and is named "Switch to light mode"/"Switch to dark mode"; e2e and the WebKit smoke test select it by `title*="light mode"`/`"dark mode"`. 14 components call `useTheme()` and read only `isDark`/`toggleTheme`.

## Goals / Non-Goals

**Goals:** a way back to following the OS; tabs agree; the two copies of the rule are checked against each other.

**Non-Goals:** `<meta name="theme-color">`; a settings page or dropdown; changing `theme-init.js`'s behaviour or storage format.

## Decisions

**1. Storage format unchanged.** `light`/`dark` saved = a choice; no key = System. `theme-init.js` therefore needs no edit, and existing saved choices keep working. Alternative: store `system` explicitly — needs a script change and gains nothing.

**2. Cycle order relative to the OS: System → opposite(OS) → same(OS) → System.** The first click always changes what the user sees (with Playwright's pinned dark scheme: System → Light → Dark, so every existing `"light mode"` / `"dark mode"` click still lands). The last step (same(OS) → System) changes nothing visible; the name says so. Alternative: a fixed System → Light → Dark order — on a light OS the first click would do nothing visible.

**3. Context API.** Add `setting: 'system' | 'light' | 'dark'` and `cycleTheme()`; keep `isDark`. `toggleTheme` is renamed to `cycleTheme` (only TopBar calls it). Writes stay outside state updaters (StrictMode). System → `localStorage.removeItem` in a try.

**4. Name and icon.** `title` = `aria-label` = `"Theme: <current>. <action>"`, e.g. "Theme: follows system (dark). Switch to light mode", "Theme: light. Switch to dark mode", "Theme: dark. Follow system theme". The icon shows the next state, as today: Sun (→ light), Moon (→ dark), `DesktopOutlined` (→ system). The name contains the words of the action, so axe's label rules are met (no visible text).

**5. Cross-tab sync.** A `storage` event listener (fires only in *other* tabs) for `movieDash_theme`: `light`/`dark` → that choice, `null` (removed) → System. `e.key === null` (storage cleared) → System. Guarded by try for blocked storage.

**6. One rule, tested against the script.** `src/theme/resolveTheme.ts`: `resolveTheme(saved: unknown, osDark: boolean | null): 'dark' | 'light'` (`null` = `matchMedia` unavailable). `ThemeContext` uses it. `tests/unit/themeInit.test.ts` reads `public/theme-init.js`, runs it in `node:vm` with a fake `document.documentElement.setAttribute`, `localStorage` (value / throwing) and `window.matchMedia` (dark / light / throwing) for all 15 combinations, and asserts the attribute equals `resolveTheme(...)`. A deliberate one-line mutation (default `light`) is tried once during implementation to see the test fail, then reverted.

## Risks / Trade-offs

- [Users used to a two-state toggle hit the System step] → it follows a visible light/dark pair, and the name announces it; one more click returns to their theme.
- [The `storage` event also fires when another app on the same origin clears storage (`key === null`)] → falls back to System, which is what the reloaded tab would show too.
- [An open tab that loses its choice via sync re-subscribes to the OS listener] → the existing `hasChoice` effect already does that when `choice` becomes null.
