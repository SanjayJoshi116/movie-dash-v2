export type ThemeName = 'dark' | 'light';

/** A saved theme value, or `null` for anything else (no key, another app's value, junk). */
export function savedTheme(saved: unknown): ThemeName | null {
  return saved === 'dark' || saved === 'light' ? saved : null;
}

/**
 * The theme rule: a saved light/dark choice wins, else the OS preference, else dark. `osDark` is
 * `null` when the OS preference can't be read (no `matchMedia`). `public/theme-init.js` applies the
 * same rule before the app loads; `tests/unit/themeInit.test.ts` checks the two agree.
 */
export function resolveTheme(saved: unknown, osDark: boolean | null): ThemeName {
  return savedTheme(saved) ?? (osDark === false ? 'light' : 'dark');
}

/** The theme control's setting: follow the OS (`system`, nothing saved) or a saved choice. */
export type ThemeSetting = 'system' | ThemeName;

/**
 * The setting one click on the theme control moves to: system → the opposite of the OS theme → the
 * OS theme → system. So the first click always changes what the user sees.
 */
export function nextThemeSetting(setting: ThemeSetting, osTheme: ThemeName): ThemeSetting {
  const opposite: ThemeName = osTheme === 'dark' ? 'light' : 'dark';
  if (setting === 'system') return opposite;
  if (setting === opposite) return osTheme;
  return 'system';
}
