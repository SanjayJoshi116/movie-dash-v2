// The Movies sort's ids and their address form (`movies-sort-model`). Kept apart from `movieSorts.ts`
// (the comparators, which need the language table) because the landing route's `filterUrl.ts` reads it.

export const SORT_FIELDS = [
  'id', 'name', 'language', 'runtime', 'year', 'genres', 'director', 'actors', 'company', 'country', 'vote', 'released',
] as const;
export type SortField = (typeof SORT_FIELDS)[number];
export type SortDir = 'asc' | 'desc';
export interface SortState { field: SortField; dir: SortDir }

export const isSortField = (value: string): value is SortField => (SORT_FIELDS as readonly string[]).includes(value);

/** `{ field: 'vote', dir: 'desc' }` → `vote-desc`, the address's `sort` value. */
export const sortToParam = (sort: SortState): string => `${sort.field}-${sort.dir}`;

/** The sort a `sort` value names, or `null` (no sort) for anything else. */
export function sortFromParam(raw: string | null): SortState | null {
  if (raw === null) return null;
  const match = /^([a-z]+)-(asc|desc)$/.exec(raw.trim());
  if (!match || !isSortField(match[1])) return null;
  return { field: match[1], dir: match[2] as SortDir };
}
