import type { Movie } from '../types/movie';
import { movieNumbers, releaseCutoff } from './movieNumbers';
import { groupByField, topNWithOther, countIntoBuckets, ratingPool, continuousYears } from './statsHelpers';
import { RATING_BUCKETS } from './chartBuckets';
import { formatDateDDMMYYYY } from './formatDate';

/** The release trend's span: this many continuous years. */
export const TREND_YEARS = 10;

/** How many Recent Releases the Dashboard lists. */
const RECENT_COUNT = 5;

/** The lowest rating a "Pick something to watch" film may have. */
const PICK_MIN_VOTE = 7;

export interface DashboardData {
  stats: {
    totalMovies: number;
    /** `null` = no rated movie. */
    avgRating: number | null;
    /** Whole minutes; `null` = no known runtime. */
    avgRuntime: number | null;
    /** Sum of known (positive) revenues. */
    totalRevenue: number;
  };
  highlights: { topRated: Movie | null; mostVoted: Movie | null; newest: Movie | null };
  /** Continuous years and their release counts (empty when no movie has a year). */
  trend: { years: number[]; counts: number[] };
  /** Genre counts, top named genres plus "Other". */
  genreCounts: Record<string, number>;
  /** One count per `RATING_BUCKETS` entry; unrated movies skipped. */
  ratingCounts: number[];
  /** Released movies, newest release date first. */
  recent: Movie[];
  /** Films "Pick something to watch" chooses from: Top Rated's vote-count rule, rated 7+, released (undated allowed). */
  watchPool: Movie[];
}

const average = (values: number[]): number | null => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : null);

/**
 * Every figure the Dashboard shows, from the catalogue and today's date (pure, so the rules are
 * unit-tested): unknown values per `movieNumbers`, Top Rated from `ratingPool`, ties keep the
 * earlier row, and films dated after today (`isReleased`'s rule) never lead Newest/Recent, extend
 * the trend or get picked to watch.
 */
export function computeDashboard(movies: Movie[], today: Date): DashboardData {
  const votes: number[] = [];
  const runtimes: number[] = [];
  let totalRevenue = 0;
  let mostVoted: Movie | null = null;
  let topVoteCount = 0;
  let newest: Movie | null = null;
  let newestTime = -Infinity;
  const cutoff = releaseCutoff(today);
  const released: Movie[] = [];

  for (const m of movies) {
    const { vote, runtime, revenue, voteCount, releaseTime } = movieNumbers(m);
    if (vote !== null) votes.push(vote);
    if (runtime !== null) runtimes.push(runtime);
    totalRevenue += revenue ?? 0;
    if (voteCount !== null && voteCount > topVoteCount) { topVoteCount = voteCount; mostVoted = m; }
    if (releaseTime !== null && releaseTime <= cutoff) {
      released.push(m);
      if (releaseTime > newestTime) { newestTime = releaseTime; newest = m; }
    }
  }

  // Same vote-count rule as Stats › Explore "Highest Rated"; unrated movies are never picked.
  // The same pool feeds the random pick.
  let topRated: Movie | null = null;
  let topVote = 0;
  const watchPool: Movie[] = [];
  for (const m of ratingPool(movies).pool) {
    const { vote, releaseTime } = movieNumbers(m);
    if (vote === null) continue;
    if (vote > topVote) { topVote = vote; topRated = m; }
    if (vote >= PICK_MIN_VOTE && (releaseTime === null || releaseTime <= cutoff)) watchPool.push(m);
  }

  // A continuous span ending at the latest release year, but never after the current year; gaps are 0.
  const byYear = groupByField(movies, 'Release Year');
  const years = Object.keys(byYear).map((y) => parseInt(y, 10)).filter((y) => !isNaN(y));
  const last = years.length ? Math.min(Math.max(...years), today.getFullYear()) : null;
  const trendYears = continuousYears(last === null ? null : last - TREND_YEARS + 1, last);

  const avgRuntime = average(runtimes);
  return {
    stats: {
      totalMovies: movies.length,
      avgRating: average(votes),
      avgRuntime: avgRuntime === null ? null : Math.round(avgRuntime),
      totalRevenue,
    },
    highlights: { topRated, mostVoted, newest },
    trend: { years: trendYears, counts: trendYears.map((y) => byYear[String(y)] ?? 0) },
    genreCounts: topNWithOther(groupByField(movies, 'Genres')),
    ratingCounts: countIntoBuckets(votes, RATING_BUCKETS),
    recent: released
      .sort((a, b) => (movieNumbers(b).releaseTime ?? 0) - (movieNumbers(a).releaseTime ?? 0))
      .slice(0, RECENT_COUNT),
    watchPool,
  };
}

/** "36,110 votes" / "1 vote". */
export const formatVoteCount = (count: number): string => `${count.toLocaleString('en-US')} ${count === 1 ? 'vote' : 'votes'}`;

/**
 * The movie added last: the catalogue's last row. The file is append-only in add order (imports and
 * Undo restores append; rewrites keep the order), so no date is needed to find it.
 */
export const lastAdded = (movies: readonly Movie[]): Movie | null => movies[movies.length - 1] ?? null;

const ADDED_DAY = /^(\d{4}-\d{2}-\d{2})(?:\s|$)/;

/**
 * The day a movie was added (`Date Added`, written by imports as local `YYYY-MM-DD HH:mm`) as
 * DD-MM-YYYY, or `null` when the row has none. Not a `Movie` field: older rows and hand-made files lack
 * the column, and normalizeMovie keeps extra keys as they came. No Date.parse: only the day is shown.
 */
export function addedDate(movie: Movie): string | null {
  const raw = (movie as unknown as Record<string, unknown>)['Date Added'];
  const day = typeof raw === 'string' ? ADDED_DAY.exec(raw.trim())?.[1] : undefined;
  return day ? formatDateDDMMYYYY(day) : null;
}

/**
 * A random film from `pool` (`computeDashboard().watchPool`), never the one with `excludeId` when another film is available, so a second
 * press always changes the pick. `null` for an empty pool. `random` is injectable for tests.
 */
export function pickToWatch(pool: readonly Movie[], random: () => number = Math.random, excludeId?: string): Movie | null {
  const others = excludeId === undefined ? pool : pool.filter((m) => m['Movie ID'] !== excludeId);
  // Only the excluded film qualifies (or every row shares its id): picking it again beats picking nothing.
  const choices = others.length > 0 ? others : pool;
  if (choices.length === 0) return null;
  return choices[Math.min(choices.length - 1, Math.floor(random() * choices.length))];
}
