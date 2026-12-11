import { movieField, type Movie } from '../types/movie';
import { movieNumbers } from './movieNumbers';
import { getLanguageName } from './languages';
import type { SortDir, SortField, SortState } from './sortFields';

// The Movies page's one sort model (`movies-sort-model`): the table's sortable columns and the grid's
// "Sort by" offer these fields, one `{ field, dir }` state drives both, and the address carries it
// (`sort=vote-desc`). Unknown values sort last in both directions, like the charts and filters treat them.

export { SORT_FIELDS, isSortField } from './sortFields';
export type { SortDir, SortField, SortState } from './sortFields';

interface SortSpec {
  label: string;
  /** The value compared; `null` = unknown (sorted last). */
  value: (movie: Movie) => number | string | null;
  /** The direction a newly picked field starts in: newest/highest/longest first for numbers. */
  firstDir: SortDir;
  /** The table hides this column below this breakpoint (antd `responsive`); a sort on a hidden column is cleared. */
  hiddenBelow?: 'md' | 'lg';
}

const textOf = (movie: Movie, column: keyof Movie): string | null => movieField(movie, column) || null;

export const MOVIE_SORTS: Readonly<Record<SortField, SortSpec>> = {
  id: { label: 'ID', value: (m) => movieNumbers(m).id, firstDir: 'asc' },
  name: { label: 'Name', value: (m) => textOf(m, 'Name'), firstDir: 'asc' },
  // The name shown, not the ISO code (de/el/en → English, German, Greek).
  language: { label: 'Language', value: (m) => textOf(m, 'Language') && getLanguageName(m.Language), firstDir: 'asc' },
  runtime: { label: 'Runtime', value: (m) => movieNumbers(m).runtime, firstDir: 'desc' },
  year: { label: 'Year', value: (m) => movieNumbers(m).year, firstDir: 'desc' },
  genres: { label: 'Genres', value: (m) => textOf(m, 'Genres'), firstDir: 'asc', hiddenBelow: 'md' },
  director: { label: 'Director', value: (m) => textOf(m, 'Director'), firstDir: 'asc' },
  actors: { label: 'Actors/Actresses', value: (m) => textOf(m, 'Actors/Actresses'), firstDir: 'asc', hiddenBelow: 'lg' },
  company: { label: 'Production Company', value: (m) => textOf(m, 'Production Company'), firstDir: 'asc', hiddenBelow: 'lg' },
  country: { label: 'Country', value: (m) => textOf(m, 'Production Country'), firstDir: 'asc', hiddenBelow: 'md' },
  vote: { label: 'Rating', value: (m) => movieNumbers(m).vote, firstDir: 'desc' },
  released: { label: 'Release Date', value: (m) => movieNumbers(m).releaseTime, firstDir: 'desc' },
};

/** Numbers inside names by value ("Saw 2" < "Saw 10"), case and accents ignored; articles are not skipped. */
const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

/** A comparator for `field` in `dir`: known values in order, unknown (`null`) after them in both directions. */
export function compareMovies(field: SortField, dir: SortDir): (a: Movie, b: Movie) => number {
  const { value } = MOVIE_SORTS[field];
  const compare = compareValues(dir);
  return (a, b) => compare(value(a), value(b));
}

function compareValues(dir: SortDir): (va: number | string | null, vb: number | string | null) => number {
  const sign = dir === 'asc' ? 1 : -1;
  return (va, vb) => {
    if (va === null || vb === null) return va === vb ? 0 : va === null ? 1 : -1;
    const order = typeof va === 'number' && typeof vb === 'number' ? va - vb : collator.compare(String(va), String(vb));
    return sign * order;
  };
}

/** `movies` in `sort`'s order (a copy; ties keep their catalogue order), or `movies` itself with no sort. */
export function sortMoviesBy(movies: Movie[], sort: SortState | null): Movie[] {
  if (!sort) return movies;
  // Each row's value is read once, not twice per comparison.
  const { value } = MOVIE_SORTS[sort.field];
  const compare = compareValues(sort.dir);
  return movies
    .map((movie) => ({ movie, v: value(movie) }))
    .sort((a, b) => compare(a.v, b.v))
    .map(({ movie }) => movie);
}

/** Whether the table hides `field`'s column at this width (unknown breakpoints count as shown). */
export function isSortColumnHidden(field: SortField, screens: Partial<Record<'md' | 'lg', boolean>>): boolean {
  const below = MOVIE_SORTS[field].hiddenBelow;
  return below !== undefined && screens[below] === false;
}
