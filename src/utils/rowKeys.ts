import type { Movie } from '../types/movie';

/**
 * Unique React keys for catalogue rows (B310). A hand-edited catalogue can repeat a `Movie ID` (the
 * server serves both rows; the first wins a lookup by id), and keying lists by id alone made React
 * warn about duplicate keys and could mix the rows up across updates. `MoviesContext` assigns the
 * keys once per load: the first row with an id keeps the id itself, a later row with the same id
 * gets `<id>#<n>` with the lowest n ≥ 2 that is neither another row's id nor a key already given
 * (ids are any 1–32 characters, so `77#2` can be a real id). Keyed by row object (rows are
 * replaced, not mutated), like `movieNumbers`, so every list reads the same key with `rowKey(movie)`.
 */
const keys = new WeakMap<Movie, string>();

/** Records each row's key; returns the same array, for `setMovies(assignRowKeys(rows))`. */
export function assignRowKeys<T extends readonly Movie[]>(movies: T): T {
  const taken = new Set(movies.map((m) => m['Movie ID']));
  const seen = new Set<string>();
  for (const m of movies) {
    const id = m['Movie ID'];
    if (!seen.has(id)) {
      seen.add(id);
      keys.set(m, id);
      continue;
    }
    let n = 2;
    while (taken.has(`${id}#${n}`)) n++;
    const key = `${id}#${n}`;
    taken.add(key);
    keys.set(m, key);
  }
  return movies;
}

/** The row's key: its id, or `<id>#<n>` for a repeat. A row no load assigned (a test row) is its id. */
export function rowKey(movie: Movie): string {
  return keys.get(movie) ?? movie['Movie ID'];
}

/**
 * The table's ticked row keys for a selection of ids: every shown row with a selected id, so rows
 * repeating an id tick together (bulk actions act on every row with the id). A selected id with no
 * shown row keeps its own key, so antd doesn't drop it.
 */
export function selectionKeys(selectedIds: readonly string[], movies: readonly Movie[]): string[] {
  const selected = new Set(selectedIds);
  const shown = movies.filter((m) => selected.has(m['Movie ID']));
  const shownIds = new Set(shown.map((m) => m['Movie ID']));
  return [...shown.map(rowKey), ...selectedIds.filter((id) => !shownIds.has(id))];
}

/**
 * The ids selected after antd reports the ticked keys `next`: an id whose row was unticked leaves
 * (with every row repeating it), an id whose row was ticked joins. Order: kept ids, then new ones.
 */
export function selectionAfterChange(selectedIds: readonly string[], movies: readonly Movie[], next: readonly string[]): string[] {
  const before = new Set(selectedIds);
  const ticked = new Set(next);
  const idOf = new Map(movies.map((m) => [rowKey(m), m['Movie ID']]));
  const removed = new Set(movies.filter((m) => before.has(m['Movie ID']) && !ticked.has(rowKey(m))).map((m) => m['Movie ID']));
  const added = new Set([...ticked].map((k) => idOf.get(k) ?? k).filter((id) => !before.has(id)));
  return [...selectedIds.filter((id) => !removed.has(id)), ...added];
}
