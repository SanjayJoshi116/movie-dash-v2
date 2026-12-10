export interface Movie {
  'Movie ID': string;
  'Name': string;
  'Language': string;
  'Runtime': string;
  'Release Year': string;
  'Genres': string;
  'Director': string;
  'Actors/Actresses': string;
  'Production Company': string;
  'Production Country': string;
  'Box Office Revenue': string;
  'Budget': string;
  'Popularity Score': string;
  'Vote Average': string;
  'Vote Count': string;
  'Poster URL'?: string;
  'Release Date': string;
}

/** Every Movie field, in the CSV's column order — the fixed column set for CSV export. */
export const CATALOGUE_COLUMNS = [
  'Movie ID', 'Name', 'Language', 'Runtime', 'Release Year', 'Genres', 'Director',
  'Actors/Actresses', 'Production Company', 'Production Country', 'Box Office Revenue',
  'Budget', 'Popularity Score', 'Vote Average', 'Vote Count', 'Poster URL', 'Release Date',
] as const satisfies readonly (keyof Movie)[];

// Compile-time check: adding a Movie field without listing it above fails the build here.
type MissingColumn = Exclude<keyof Movie, (typeof CATALOGUE_COLUMNS)[number]>;
const _allColumnsListed: [MissingColumn] extends [never] ? true : never = true;
void _allColumnsListed;

/** The Movies page's list filters: each holds the selected values (see `LIST_FACETS`). */
export type ListFilterKey =
  | 'languages' | 'genres' | 'directors' | 'actors' | 'countries' | 'companies' | 'keywords' | 'missing';

export interface FilterState {
  search: string;
  languages: string[];
  genres: string[];
  directors: string[];
  actors: string[];
  countries: string[];
  companies: string[];
  keywords: string[];
  /** Missing-data options (`MISSING_OPTIONS`): lists the movies missing any of them. */
  missing: string[];
  /** Keys of the multi-valued list filters in "all" mode (a movie needs every selected value). */
  matchAll: ListFilterKey[];
  yearRange: [number, number] | null;
  voteRange: [number, number] | null;
  runtimeRange: [number, number] | null;
  revenueRange: [number, number] | null;
}

/** No search, no filters: the Movies page's starting state and "Clear all". */
export const DEFAULT_FILTERS: FilterState = {
  search: '',
  languages: [],
  genres: [],
  directors: [],
  actors: [],
  countries: [],
  companies: [],
  keywords: [],
  missing: [],
  matchAll: [],
  yearRange: null,
  voteRange: null,
  runtimeRange: null,
  revenueRange: null,
};

export interface StatsCounters {
  totalMovies: number;
  avgRuntime: number;
  longestRuntime: number;
  shortestRuntime: number;
  totalTimeSpent: number;
}
