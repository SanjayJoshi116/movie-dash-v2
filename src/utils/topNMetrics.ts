import type { Movie } from '../types/movie';
import { isReleased, movieNumbers, type MovieNumbers } from './movieNumbers';
import { ratingPool } from './statsHelpers';
import { formatDateDDMMYYYY } from './formatDate';

// The Stats Top 10 rankings (`stats-explore-tab`), declared once: what each ranks, which movies may
// enter, and how its value reads. Pure, unit-tested in `tests/unit/topNMetrics.test.ts`.

export type TopNMetricKey =
  | 'highest_rated' | 'lowest_rated' | 'most_voted'
  | 'longest_runtime' | 'shortest_runtime' | 'most_recent' | 'oldest';

export interface TopNMetric {
  key: TopNMetricKey;
  label: string;
  /** The movies that may be ranked, and whether the vote minimum applied (rating metrics). */
  pool: (movies: Movie[], today: Date) => { pool: Movie[]; cutoffApplied: boolean };
  /** The ranked value; `null` = unknown, left out. */
  value: (n: MovieNumbers) => number | null;
  dir: 'desc' | 'asc';
  /** The value as shown ("7.3 / 10", "142 min", "36,110 votes", "15-01-2001"). */
  format: (movie: Movie, n: MovieNumbers) => string;
}

const all = (movies: Movie[]) => ({ pool: movies, cutoffApplied: false });
/** By release date, falling back to 1 January of the year; neither → unknown. */
const releaseValue = (n: MovieNumbers): number | null => n.releaseTime ?? (n.year === null ? null : Date.UTC(n.year, 0, 1));
const formatRating = (_m: Movie, n: MovieNumbers) => `${(n.vote ?? 0).toFixed(1)} / 10`;
const formatRuntime = (_m: Movie, n: MovieNumbers) => `${n.runtime ?? 0} min`;
const formatRelease = (m: Movie, n: MovieNumbers) =>
  n.releaseTime !== null ? formatDateDDMMYYYY(m['Release Date']) : String(n.year ?? '');

/** Every Top 10 ranking, in menu order. No popularity: it is recorded at import, not comparable. */
export const TOP_N_METRICS: readonly TopNMetric[] = [
  { key: 'highest_rated', label: 'Highest Rated', pool: ratingPool, value: (n) => n.vote, dir: 'desc', format: formatRating },
  { key: 'lowest_rated', label: 'Lowest Rated', pool: ratingPool, value: (n) => n.vote, dir: 'asc', format: formatRating },
  {
    key: 'most_voted', label: 'Most Voted', pool: all, dir: 'desc',
    value: (n) => (n.voteCount !== null && n.voteCount > 0 ? n.voteCount : null),
    format: (_m, n) => `${(n.voteCount ?? 0).toLocaleString('en-US')} votes`,
  },
  { key: 'longest_runtime', label: 'Longest Runtime', pool: all, value: (n) => n.runtime, dir: 'desc', format: formatRuntime },
  { key: 'shortest_runtime', label: 'Shortest Runtime', pool: all, value: (n) => n.runtime, dir: 'asc', format: formatRuntime },
  {
    key: 'most_recent', label: 'Most Recent', dir: 'desc', value: releaseValue, format: formatRelease,
    // Announced, future-dated films are not "recent releases" (the Dashboard's rule). An undated row
    // ranks by its year, so it must not be a future year either (B290).
    pool: (m, today) => all(m.filter((movie) => {
      if (!isReleased(movie, today)) return false;
      const { releaseTime, year } = movieNumbers(movie);
      return releaseTime !== null || year === null || year <= today.getFullYear();
    })),
  },
  { key: 'oldest', label: 'Oldest', pool: all, value: releaseValue, dir: 'asc', format: formatRelease },
];

export const DEFAULT_TOP_N_METRIC: TopNMetricKey = 'highest_rated';

export function topNMetric(key: TopNMetricKey): TopNMetric {
  return TOP_N_METRICS.find((m) => m.key === key)!;
}

export interface RankedMovie {
  movie: Movie;
  /** The formatted value. */
  display: string;
}

/**
 * The top `n` movies for this metric: the metric's pool, unknown values left out, sorted in the
 * metric's direction (ties keep catalogue order), each with its formatted value.
 */
export function rankTopN(movies: Movie[], key: TopNMetricKey, today: Date, n = 10): { ranked: RankedMovie[]; cutoffApplied: boolean } {
  const metric = topNMetric(key);
  const { pool, cutoffApplied } = metric.pool(movies, today);
  const sign = metric.dir === 'desc' ? -1 : 1;
  const ranked = pool
    .map((movie) => {
      const numbers = movieNumbers(movie);
      return { movie, numbers, value: metric.value(numbers) };
    })
    .filter((e): e is typeof e & { value: number } => e.value !== null)
    .sort((a, b) => sign * (a.value - b.value))
    .slice(0, n)
    .map(({ movie, numbers }) => ({ movie, display: metric.format(movie, numbers) }));
  return { ranked, cutoffApplied };
}
