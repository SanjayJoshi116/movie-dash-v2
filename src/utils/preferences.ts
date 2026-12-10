// Small UI preferences kept in localStorage (`movies-revenue-and-view`): like the theme, a value is
// written only when the user changes it, read once on mount and checked against what is still
// offered. Storage that throws (blocked site data, quota) just means nothing is remembered.

export const PREF_KEYS = {
  moviesView: 'movieDash_moviesView',
  tablePageSize: 'movieDash_tablePageSize',
  gridPageSize: 'movieDash_gridPageSize',
} as const;

/** The saved value for `key` if it is one of `allowed`, else `null`. */
export function readPref<T extends string>(key: string, allowed: readonly T[]): T | null {
  try {
    const saved = localStorage.getItem(key);
    return saved !== null && (allowed as readonly string[]).includes(saved) ? (saved as T) : null;
  } catch {
    return null;
  }
}

export function writePref(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch { /* storage blocked or full: not remembered */ }
}
