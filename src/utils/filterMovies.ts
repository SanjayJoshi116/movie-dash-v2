import type { FilterState, ListFilterKey, Movie } from '../types/movie';
import { matchesSearch } from './search';
import { movieNumbers } from './movieNumbers';
import { LIST_FACETS, RANGE_FACETS, facetValues, isMatchAll, type ListFacet } from './filterFacets';

// The Movies page's predicate (`movies-filter-facets`). `searchTerm` is the search to apply: the page
// passes its debounced, trimmed search (`filters.search` is ignored here).

/** The search and every active range: an unknown value (no year, unrated, runtime/revenue ≤ 0) never matches. */
function passesSearchAndRanges(movie: Movie, filters: FilterState, searchTerm: string): boolean {
  if (searchTerm && !matchesSearch(movie, searchTerm)) return false;
  const numbers = movieNumbers(movie);
  return RANGE_FACETS.every(({ key, value }) => {
    const bounds = filters[key];
    if (bounds === null) return true;
    const v = value(numbers);
    return v !== null && v >= bounds[0] && v <= bounds[1];
  });
}

/** A list filter with a selection matches a movie holding any selected value, or every one in "all" mode. */
function passesFacet(movie: Movie, filters: FilterState, facet: ListFacet): boolean {
  const selected = filters[facet.key];
  if (selected.length === 0) return true;
  const values = facetValues(movie, facet);
  return isMatchAll(filters, facet)
    ? selected.every((v) => values.includes(v))
    : selected.some((v) => values.includes(v));
}

/** Whether `movie` passes the Movies page's search and filters. */
function matchesFilters(movie: Movie, filters: FilterState, searchTerm: string): boolean {
  return passesSearchAndRanges(movie, filters, searchTerm) && LIST_FACETS.every((f) => passesFacet(movie, filters, f));
}

/** The movies the Movies page lists for these filters and search, in catalogue order. */
export function filterMovies(movies: readonly Movie[], filters: FilterState, searchTerm: string): Movie[] {
  return movies.filter((movie) => matchesFilters(movie, filters, searchTerm));
}

/**
 * For each list filter, how many movies each of its values would list: counted with every *other*
 * filter and the search applied, or — in "all" mode — with the filter's own selection too (the count
 * is then the result of adding that value). One pass over the movies.
 */
export function countFacetOptions(movies: readonly Movie[], filters: FilterState, searchTerm: string): Record<ListFilterKey, Map<string, number>> {
  const counts = Object.fromEntries(LIST_FACETS.map((f) => [f.key, new Map<string, number>()])) as Record<ListFilterKey, Map<string, number>>;
  for (const movie of movies) {
    if (!passesSearchAndRanges(movie, filters, searchTerm)) continue;
    const failed = LIST_FACETS.filter((f) => !passesFacet(movie, filters, f));
    // Failing nothing: counts for every filter. Failing exactly one "any"-mode filter: counts for
    // that one, since its selection is what the count leaves out.
    const countFor = failed.length === 0
      ? LIST_FACETS
      : failed.length === 1 && !isMatchAll(filters, failed[0]) ? failed : [];
    for (const facet of countFor) {
      const tally = counts[facet.key];
      for (const v of facetValues(movie, facet)) tally.set(v, (tally.get(v) ?? 0) + 1);
    }
  }
  return counts;
}
