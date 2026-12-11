// Small UI preferences kept in localStorage (`movies-revenue-and-view`), or for the tab's session
// with `session` (the Stats Top 10 ranking, `stats-explore-tab`): like the theme, a value is
// written only when the user changes it, read once on mount and checked against what is still
// offered. Storage that throws (blocked site data, quota) just means nothing is remembered.

export const PREF_KEYS = {
  moviesView: 'movieDash_moviesView',
  tablePageSize: 'movieDash_tablePageSize',
  gridPageSize: 'movieDash_gridPageSize',
  /** sessionStorage. */
  topNMetric: 'movieDash_topNMetric_v1',
} as const;

// Picked inside each try: merely reading `localStorage` throws when site data is blocked.
const store = (session: boolean): Storage => (session ? sessionStorage : localStorage);

/** The saved value for `key` if it is one of `allowed`, else `null`. */
export function readPref<T extends string>(key: string, allowed: readonly T[], session = false): T | null {
  try {
    const saved = store(session).getItem(key);
    return saved !== null && (allowed as readonly string[]).includes(saved) ? (saved as T) : null;
  } catch {
    return null;
  }
}

export function writePref(key: string, value: string, session = false): void {
  try {
    store(session).setItem(key, value);
  } catch { /* storage blocked or full: not remembered */ }
}
