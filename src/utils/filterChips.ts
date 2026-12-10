import type { FilterState, ListFilterKey } from '../types/movie';
import { getLanguageName } from './languages';
import { formatRevenue } from './statsHelpers';
import { searchTokens } from './searchTokens';
import { LIST_FACETS, RANGE_FACETS, isMatchAll, withListValues, type ListFacet, type RangeFilterKey } from './filterFacets';

// Chips show the real bounds (drill-downs send e.g. [2, 3.999] so the list matches the bar),
// trimmed to at most 3 decimals: 2 → "2", 6.5 → "6.5", 3.999 → "3.999".
function formatVote(n: number): string {
  return String(Number(n.toFixed(3)));
}

/** How each range filter's chip reads; a new range filter fails to compile until it has one. */
const RANGE_CHIPS: Record<RangeFilterKey, (range: [number, number]) => string> = {
  yearRange: ([lo, hi]) => `Year: ${lo}–${hi}`,
  voteRange: ([lo, hi]) => `Vote: ${formatVote(lo)}–${formatVote(hi)}`,
  runtimeRange: ([lo, hi]) => `Runtime: ${Math.round(lo)}–${Math.round(hi)}m`,
  revenueRange: ([lo, hi]) => `Revenue: ${formatRevenue(lo)}–${formatRevenue(hi)}`,
};

// Display rules that need a module the landing route doesn't load (filterFacets.ts is on it).
const DISPLAY: Partial<Record<ListFilterKey, (value: string) => string>> = { languages: getLanguageName };

/** How a list filter's value is shown (option label, chip): a fixed option's label, a language's name, else as stored. */
export function displayFacetValue(facet: ListFacet, value: string): string {
  return facet.options?.find((o) => o.value === value)?.label ?? DISPLAY[facet.key]?.(value) ?? value;
}

/** "1 movie", "1,989 movies". */
export function formatMovieCount(n: number): string {
  return `${n.toLocaleString('en-US')} ${n === 1 ? 'movie' : 'movies'}`;
}

export interface FilterChip {
  key: string;
  label: string;
  onClose: () => void;
}

// A search with no words (blank, only spaces or quotes) is no search.
const hasSearch = (search: string) => searchTokens(search).length > 0;

/** Whether any search or filter is active ("all" mode alone filters nothing). */
export function isFiltersActive(filters: FilterState): boolean {
  return (
    hasSearch(filters.search) ||
    LIST_FACETS.some((f) => filters[f.key].length > 0) ||
    RANGE_FACETS.some((f) => filters[f.key] !== null)
  );
}

export function buildFilterChips(filters: FilterState, onChange: (filters: FilterState) => void): FilterChip[] {
  const chips: FilterChip[] = [];

  const term = filters.search.trim();
  if (hasSearch(term)) {
    chips.push({ key: 'search', label: `Search: ${term}`, onClose: () => onChange({ ...filters, search: '' }) });
  }
  for (const facet of LIST_FACETS) {
    const selected = filters[facet.key];
    const prefix = isMatchAll(filters, facet) ? `${facet.label} (all of)` : facet.label;
    for (const value of selected) {
      chips.push({
        key: `${facet.param}-${value}`,
        label: `${prefix}: ${displayFacetValue(facet, value)}`,
        onClose: () => onChange(withListValues(filters, facet.key, selected.filter((v) => v !== value))),
      });
    }
  }
  for (const facet of RANGE_FACETS) {
    const range = filters[facet.key];
    if (range) {
      chips.push({ key: facet.param, label: RANGE_CHIPS[facet.key](range), onClose: () => onChange({ ...filters, [facet.key]: null }) });
    }
  }

  return chips;
}
