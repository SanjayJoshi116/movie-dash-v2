import type { Movie } from '../types/movie';
import { movieNumbers } from './movieNumbers';
import { groupByField, topNWithOther } from './statsHelpers';

// The Stats Overview summary figures (`stats-overview-honest`), computed once per scope and rendered
// directly (no count-up). `null` = unknown: no movie in scope has a known runtime / a year.
// Unit-tested in `tests/unit/overviewFigures.test.ts`.

export interface OverviewFigures {
  avgRuntime: number | null;
  longest: number | null;
  shortest: number | null;
  /** Sum of the known runtimes, in minutes. */
  totalRuntime: number | null;
  /** The movies with the longest / shortest runtime (several on a tie), in catalogue order. */
  longestFilms: Movie[];
  shortestFilms: Movie[];
  earliest: number | null;
  latest: number | null;
}

/**
 * Movies per production country, 7 largest + "Other" (`stats-tabs-regroup`): a co-production counts
 * once toward each of its countries.
 */
export function countryCounts(movies: Movie[]): Record<string, number> {
  return topNWithOther(groupByField(movies, 'Production Country'));
}

export function overviewFigures(movies: readonly Movie[]): OverviewFigures {
  let total = 0;
  let known = 0;
  let longest: number | null = null;
  let shortest: number | null = null;
  let longestFilms: Movie[] = [];
  let shortestFilms: Movie[] = [];
  let earliest: number | null = null;
  let latest: number | null = null;
  for (const m of movies) {
    const { runtime, year } = movieNumbers(m);
    if (year !== null) {
      if (earliest === null || year < earliest) earliest = year;
      if (latest === null || year > latest) latest = year;
    }
    // `runtime` is whole minutes (a fractional cell floored), so a tie is exact.
    if (runtime === null) continue;
    total += runtime;
    known++;
    if (longest === null || runtime > longest) { longest = runtime; longestFilms = [m]; } else if (runtime === longest) longestFilms.push(m);
    if (shortest === null || runtime < shortest) { shortest = runtime; shortestFilms = [m]; } else if (runtime === shortest) shortestFilms.push(m);
  }
  return {
    avgRuntime: known === 0 ? null : total / known,
    longest,
    shortest,
    totalRuntime: known === 0 ? null : total,
    longestFilms,
    shortestFilms,
    earliest,
    latest,
  };
}
