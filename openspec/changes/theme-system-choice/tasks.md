## 1. Rule

- [x] 1.1 `src/theme/resolveTheme.ts` (`resolveTheme(saved, osDark)`, design 6); `ThemeContext` uses it
- [ ] 1.2 `tests/unit/themeInit.test.ts`: run `public/theme-init.js` in `node:vm` for the 15 combinations and compare with `resolveTheme`; check once that a mutated default fails it, then revert

## 2. Three settings

- [x] 2.1 `ThemeContext`: `setting` + `cycleTheme()` with the OS-relative order (design 2, 3); System removes the key; `toggleTheme` removed
- [x] 2.2 `storage` listener for `movieDash_theme` (`light`/`dark`/removed/cleared), try-guarded (design 5)
- [x] 2.3 `TopBar`: name/title `"Theme: <current>. <action>"`, icon for the next state incl. `DesktopOutlined` (design 4)

## 3. e2e

- [x] 3.1 Three clicks on a dark system → no saved key; `emulateMedia` light → light theme, also after reload
- [x] 3.2 Button name on first visit contains "follows system" and "light mode"
- [x] 3.3 Two pages in one context: switch to light in one → the other's `data-theme` is light without reload
- [x] 3.4 Existing theme tests and the WebKit smoke step still pass unchanged (selectors by `title*=`) — ✅ CI green on 6804e8d (2026-12-09)

## 4. Docs and verification

- [x] 4.1 CLAUDE.md `ThemeContext` paragraph (three settings, cycle order, `storage` sync, `resolveTheme` + parity test replacing "keep all three in sync" for the rule; the colours stay under `themeTokens.test.ts`); IDEAS.md Batch E P2.5/P2.6 status
- [x] 4.2 `npm run lint`, `npm run type-check`, `npm run test:unit`, `npm run test:e2e` (when the user allows test runs) — ✅ CI green on 6804e8d (2026-12-09)
