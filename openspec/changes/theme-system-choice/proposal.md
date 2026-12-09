## Why

The first click on the theme toggle saves a choice for good: there is no way back to following the operating system's light/dark setting short of clearing site data. A choice made in one tab also doesn't reach the app's other open tabs until they reload. And the theme rule exists twice (`ThemeContext` and the pre-paint `public/theme-init.js`), kept in step only by a CLAUDE.md note.

IDEAS.md Batch E P2.5 (trimmed: no `theme-color` meta) and the theme-parity half of P2.6 (reviewed 2026-12-09).

## What Changes

- The TopBar theme button cycles three settings: **System** (follow the OS) → the opposite of the OS theme → the OS theme → System. With the usual dark OS that is System → Light → Dark → System, so the first click still switches to light. The button's name and tooltip say the current setting and what the click does.
- Choosing System removes the saved choice; the theme follows the OS again, live, as on a first visit.
- A theme change in one tab applies to the app's other open tabs at once.
- The theme rule (saved choice, else OS, else dark) is one pure function; a unit test runs `public/theme-init.js` against it for every combination of saved value and OS setting, including blocked storage, so the pre-paint script can't drift.
- Not included: a `<meta name="theme-color">` (cosmetic, phone browser chrome only), a dropdown menu (would pull antd `Dropdown` onto the landing route).

## Capabilities

### New Capabilities
(none)

### Modified Capabilities
- `movie-browsing`: "Preferences degrade gracefully without storage" — the theme control has a System setting that clears the saved choice; theme changes reach other open tabs.
- `design-system`: new requirement — the pre-paint theme rule is checked against the app's rule.

## Impact

- Client: `src/contexts/ThemeContext.tsx` (three-state setting, `storage` listener, exposes the setting), new `src/theme/resolveTheme.ts`, `src/components/TopBar.tsx` (cycle button, third icon `DesktopOutlined`). `public/theme-init.js` unchanged (no key already means "follow the OS").
- Tests: new `tests/unit/themeInit.test.ts` (`node:vm`); e2e for the System step, the name/tooltip and cross-tab sync (a second page in the same context). Existing selectors `button[title*="light mode"]`/`"dark mode"` keep working.
- Docs: CLAUDE.md (`ThemeContext` paragraph), IDEAS.md Batch E status.
- Independent of the other Batch E changes. No bundle change beyond one icon.
