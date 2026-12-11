import {
  CATALOGUE_COLUMNS, DATE_ADDED_COLUMN, EXTRA_COLUMNS, movieField, type ListFilterKey, type Movie,
} from '../types/movie';
import { LIST_FACETS } from './filterFacets';
import { movieNumbers } from './movieNumbers';
import { formatRevenue } from './statsHelpers';
import { addedDate } from './dashboardData';
import { IMDB_ID, TMDB_ID } from './tmdbLink';

// What the details drawer shows for one movie (`movie-drawer-details`): every stored field, grouped,
// blanks left out. Pure, so the rules are unit-tested without a browser; the drawer only renders.

/** One row of a details section: plain text, or a list shown as tags. */
export interface DetailItem {
  label: string;
  text?: string;
  tags?: string[];
  /** Long text (the overview): the drawer clamps it. */
  long?: boolean;
  /** The Movies filter each of `tags` drills down to (`movie-drawer-navigation`). */
  facet?: ListFilterKey;
}

export interface DetailSection {
  key: 'story' | 'people' | 'facts' | 'numbers' | 'other';
  title: string;
  items: DetailItem[];
}

/** Columns some view already reads or this module lists by name; anything else is an "other field". */
const KNOWN_COLUMNS: ReadonlySet<string> = new Set<string>([...CATALOGUE_COLUMNS, ...EXTRA_COLUMNS, DATE_ADDED_COLUMN]);

const text = (label: string, value: string): DetailItem[] => (value ? [{ label, text: value }] : []);
/** A filterable field: its values exactly as the Movies filter reads them, so each one drills down. */
const facetItem = (label: string, facet: ListFilterKey, movie: Movie): DetailItem[] => {
  // Each name once: a cell may repeat one (an actor in two roles), which would also clash as a tag key (B283).
  const values = [...new Set(LIST_FACETS.find((f) => f.key === facet)?.values(movie) ?? [])];
  return values.length > 0 ? [{ label, tags: values, facet }] : [];
};

/** A single movie's money value: `formatRevenue` when known (> 0), else "Unknown" — never `$0`. */
export function formatMoney(value: number | null): string {
  return value === null ? 'Unknown' : formatRevenue(value);
}

/**
 * The drawer's sections for `movie`, each with its non-blank items, empty sections dropped. Vote,
 * popularity, language, runtime and release are drawn by the drawer itself (tags, colours).
 */
export function movieDetails(movie: Movie): DetailSection[] {
  const field = (column: string) => movieField(movie, column);
  const overview = field('Overview');
  const numbers = movieNumbers(movie);
  const originalTitle = field('Original Title');
  const added = addedDate(movie);

  const other: DetailItem[] = [];
  for (const key of Object.keys(movie)) {
    if (KNOWN_COLUMNS.has(key) || key.trim() === '') continue;
    other.push(...text(key, field(key)));
  }

  const sections: DetailSection[] = [
    {
      key: 'story',
      title: 'Story',
      items: [
        ...text('Tagline', field('Tagline')),
        ...(overview ? [{ label: 'Overview', text: overview, long: true }] : []),
        ...(originalTitle && originalTitle !== movie.Name.trim() ? text('Original Title', originalTitle) : []),
        ...text('Collection', field('Collection')),
      ],
    },
    {
      key: 'people',
      title: 'People',
      items: [
        ...facetItem('Director', 'directors', movie),
        ...text('Writer', field('Writer')),
        ...text('Music', field('Music Director')),
        ...facetItem('Cast', 'actors', movie),
      ],
    },
    {
      key: 'facts',
      title: 'Facts',
      items: [
        ...facetItem('Genres', 'genres', movie),
        ...facetItem('Keywords', 'keywords', movie),
        ...text('Certification', field('Certification')),
        ...text('Spoken Languages', field('Spoken Languages')),
        ...facetItem('Production Company', 'companies', movie),
        ...facetItem('Country', 'countries', movie),
        ...text('Streaming (IN)', field('Streaming (IN)')),
        ...text('Added', added ?? ''),
      ],
    },
    {
      key: 'numbers',
      title: 'Numbers',
      items: [
        // Always shown: "Unknown" is itself information here.
        { label: 'Box Office Revenue', text: formatMoney(numbers.revenue) },
        { label: 'Budget', text: formatMoney(numbers.budget) },
        ...text('Movie ID', movie['Movie ID'].trim()),
      ],
    },
    { key: 'other', title: 'Other fields', items: other },
  ];
  return sections.filter((s) => s.items.length > 0);
}

export interface MovieLinks {
  tmdb?: string;
  imdb?: string;
  trailer?: string;
}

const YOUTUBE_KEY = /^[\w-]{1,20}$/;

/**
 * Outbound links, each only when its stored value matches an allow-list and always rebuilt from the
 * matched parts, so a hand-edited cell can't become a `javascript:` or any-site link.
 */
export function movieLinks(movie: Movie): MovieLinks {
  const links: MovieLinks = {};
  const id = movie['Movie ID'].trim();
  if (TMDB_ID.test(id)) links.tmdb = `https://www.themoviedb.org/movie/${id}`;
  const imdb = movieField(movie, 'IMDb ID');
  if (IMDB_ID.test(imdb)) links.imdb = `https://www.imdb.com/title/${imdb}/`;
  const trailer = youtubeKey(movieField(movie, 'Trailer URL'));
  if (trailer) links.trailer = `https://www.youtube.com/watch?v=${trailer}`;
  return links;
}

/** The video key of an `https://www.youtube.com/watch?v=<key>` address (what the import writes), else null. */
function youtubeKey(raw: string): string | null {
  if (!raw) return null;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' || url.hostname !== 'www.youtube.com' || url.pathname !== '/watch') return null;
  const key = url.searchParams.get('v');
  return key !== null && YOUTUBE_KEY.test(key) ? key : null;
}
