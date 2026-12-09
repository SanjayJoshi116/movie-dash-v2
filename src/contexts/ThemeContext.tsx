import React, { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { nextThemeSetting, resolveTheme, savedTheme, type ThemeName, type ThemeSetting } from '../theme/resolveTheme';

interface ThemeContextValue {
  isDark: boolean;
  /** `system` while nothing is saved (the theme follows the OS), else the saved choice. */
  setting: ThemeSetting;
  /** What the next cycleTheme() moves to (for the control's name). */
  nextSetting: ThemeSetting;
  /** One click on the theme control: system → opposite of the OS → the OS theme → system. */
  cycleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  isDark: true,
  setting: 'system',
  nextSetting: 'light',
  cycleTheme: () => {},
});

// eslint-disable-next-line react-refresh/only-export-components -- hook co-located with its provider, same as MoviesContext
export const useTheme = () => useContext(ThemeContext);

// App-specific key: on a shared origin (e.g. localhost:3000) a bare 'theme' may belong to another
// app. The old 'theme' key is neither read nor removed — every value in it was written on mount
// (not chosen by the user), so it can't be told apart from a real choice.
const THEME_KEY = 'movieDash_theme';
const DARK_QUERY = '(prefers-color-scheme: dark)';

// Storage can throw (blocked site data, some private modes) — the theme must still work for the
// session rather than crash the whole app at the provider.
function readSavedTheme(): ThemeName | null {
  try {
    return savedTheme(localStorage.getItem(THEME_KEY));
  } catch {
    return null;
  }
}

/** The OS preference, or `null` when it can't be read (resolveTheme then picks dark). */
function prefersDark(): boolean | null {
  try {
    return window.matchMedia(DARK_QUERY).matches;
  } catch {
    return null;
  }
}

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // A saved choice wins; while nothing is saved, the theme follows the OS light/dark preference.
  const [choice, setChoice] = useState(readSavedTheme);
  const [osDark, setOsDark] = useState(prefersDark);
  const isDark = resolveTheme(choice, osDark) === 'dark';
  const setting: ThemeSetting = choice ?? 'system';
  const nextSetting = nextThemeSetting(setting, resolveTheme(null, osDark));

  useLayoutEffect(() => {
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
  }, [isDark]);

  // Track live OS changes (always: the cycle order and the System setting depend on them).
  // setState from the subscription callback, not the effect body.
  useEffect(() => {
    let query: MediaQueryList;
    try {
      query = window.matchMedia(DARK_QUERY);
    } catch {
      return;
    }
    const onChange = (e: MediaQueryListEvent) => setOsDark(e.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  // A choice made in another tab (the event fires only in the other tabs). `key === null` means
  // storage was cleared: back to following the OS, as a reload would show.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== null && e.key !== THEME_KEY) return;
      // Only localStorage holds the theme: a sessionStorage.clear() elsewhere also sends key null.
      try {
        if (e.storageArea !== localStorage) return;
      } catch { return; /* localStorage blocked: no choice can have been saved */ }
      setChoice(e.key === null ? null : savedTheme(e.newValue));
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Only light/dark are saved; System removes the key. Storage is written here, not inside a state
  // updater (StrictMode calls updaters twice).
  const cycleTheme = useCallback(() => {
    setChoice(nextSetting === 'system' ? null : nextSetting);
    try {
      if (nextSetting === 'system') localStorage.removeItem(THEME_KEY);
      else localStorage.setItem(THEME_KEY, nextSetting);
    } catch { /* storage unavailable — the setting just isn't remembered */ }
  }, [nextSetting]);
  const value = useMemo(
    () => ({ isDark, setting, nextSetting, cycleTheme }),
    [isDark, setting, nextSetting, cycleTheme],
  );

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
};
