import type { Movie } from '../types/movie';
import { getLanguageName } from './languages';
import { foldForSearch, searchTokens } from './searchTokens';

// Re-exported: the search rules' public home (searchTokens.ts has no language table, so the
// landing route's address encoding can use it).
export { foldForSearch, searchTokens };

/** Raw `Movie` text fields the Movies page search matches. Add new searchable text fields here. */
export const SEARCHABLE_FIELDS = [
  'Name',
  'Language',
  'Director',
  'Genres',
  'Actors/Actresses',
  'Production Company',
  'Production Country',
  'Release Year',
] as const satisfies readonly (keyof Movie)[];

type Searchable = Partial<Pick<Movie, (typeof SEARCHABLE_FIELDS)[number]>>;

// Joins the folded fields so one `includes` checks them all; a search term can't contain it, so a
// match never spans two fields.
const FIELD_SEPARATOR = String.fromCharCode(0);

// Folded searchable text per movie object, built on first search. Movie objects are replaced (not
// mutated) when the catalogue reloads, so a cached entry never goes stale and old ones are collected.
const haystacks = new WeakMap<Searchable, string>();

function haystackOf(movie: Searchable): string {
  let haystack = haystacks.get(movie);
  if (haystack === undefined) {
    const parts = SEARCHABLE_FIELDS.map((key) => movie[key] ?? '');
    parts.push(getLanguageName(movie.Language ?? ''));
    haystack = foldForSearch(parts.join(FIELD_SEPARATOR));
    haystacks.set(movie, haystack);
  }
  return haystack;
}

// The page calls matchesSearch once per movie with the same term: tokenize it once.
let lastTerm: string | undefined;
let lastTokens: string[] = [];

/**
 * Whether `movie` matches the Movies page search `term`: every word (`searchTokens`) must be found,
 * case- and accent-insensitively, as part of one of its searchable fields — different words may be
 * found in different fields, a quoted phrase within one. No words (blank term) matches everything.
 * Also matches the language's display name, since `Language` is stored as an ISO code. Shared with
 * the e2e helpers so their expected counts can't drift from the page.
 */
export function matchesSearch(movie: Searchable, term: string): boolean {
  if (term !== lastTerm) {
    lastTerm = term;
    lastTokens = searchTokens(term);
  }
  if (lastTokens.length === 0) return true;
  const haystack = haystackOf(movie);
  return lastTokens.every((token) => haystack.includes(token));
}
