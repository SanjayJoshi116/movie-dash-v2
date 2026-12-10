import type { Movie } from '../types/movie';

/**
 * A movie's vote average, or `null` when it's unrated (missing, NaN, or ≤ 0 — TMDB stores "no votes"
 * as 0). The one rule every Stats rating chart uses, so an unrated movie never lowers an average.
 */
export function parseVote(raw: string | undefined): number | null {
  const v = parseFloat(raw ?? '');
  return Number.isFinite(v) && v > 0 ? v : null;
}

/** A money cell as a number (`$`, commas and spaces ignored); `0` when blank or unparseable. */
export function parseRevenue(val: string): number {
  if (!val) return 0;
  const clean = val.replace(/[$,\s]/g, '');
  const num = parseFloat(clean);
  return isNaN(num) ? 0 : num;
}

/** A movie's numeric fields, parsed once; `null` = unknown under the project's rules. */
export interface MovieNumbers {
  /** `Movie ID` (TMDB id, whole number). */
  id: number | null;
  /** `Release Year` (whole number). */
  year: number | null;
  /** `Vote Average`; unrated (≤ 0) is unknown (`parseVote`). */
  vote: number | null;
  /** `Vote Count`; 0 is a real count. */
  voteCount: number | null;
  /**
   * `Runtime` in whole minutes (a fractional cell is floored, so the filter's inclusive whole-minute
   * ranges and the charts' half-open buckets agree); < 1 is unknown (TMDB stores a missing runtime as 0).
   */
  runtime: number | null;
  /** `Box Office Revenue`; ≤ 0 is unknown. */
  revenue: number | null;
  /** `Budget`; ≤ 0 is unknown. */
  budget: number | null;
  /** `Popularity Score`. */
  popularity: number | null;
  /** `Release Date` as a timestamp; 0 is a real date (1970-01-01). */
  releaseTime: number | null;
}

const finite = (n: number): number | null => (Number.isFinite(n) ? n : null);
const positive = (n: number): number | null => (Number.isFinite(n) && n > 0 ? n : null);

// Rows are replaced (not mutated) on every catalogue load, so a per-object cache is never stale.
const cache = new WeakMap<Movie, MovieNumbers>();

/** The movie's numbers, parsed on first use and cached per row object. */
export function movieNumbers(movie: Movie): MovieNumbers {
  let numbers = cache.get(movie);
  if (!numbers) {
    numbers = Object.freeze({
      id: finite(parseInt(movie['Movie ID'], 10)),
      year: finite(parseInt(movie['Release Year'], 10)),
      vote: parseVote(movie['Vote Average']),
      voteCount: finite(parseInt(movie['Vote Count'], 10)),
      runtime: positive(Math.floor(parseFloat(movie.Runtime))),
      revenue: positive(parseRevenue(movie['Box Office Revenue'])),
      budget: positive(parseRevenue(movie.Budget)),
      popularity: finite(parseFloat(movie['Popularity Score'])),
      releaseTime: finite(Date.parse(movie['Release Date'])),
    });
    cache.set(movie, numbers);
  }
  return numbers;
}

/**
 * Ascending comparator on one of a movie's numbers. Unknown values sort as 0 (as before movieNumbers;
 * Batch H P1.2 may move them last): the one place both Movies views take that rule from.
 */
export const compareByNumber = (field: keyof MovieNumbers) =>
  (a: Movie, b: Movie): number => (movieNumbers(a)[field] ?? 0) - (movieNumbers(b)[field] ?? 0);

/**
 * The last released `releaseTime` for the viewer's local `today`. `releaseTime` is `Date.parse('YYYY-MM-DD')`,
 * i.e. UTC midnight, so comparing it with UTC midnight of the local date lets a film dated today count
 * as released in any time zone.
 */
export const releaseCutoff = (today: Date): number => Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());

/** Released on or before `today` (local date). An undated movie counts as released. */
export function isReleased(movie: Movie, today: Date): boolean {
  const { releaseTime } = movieNumbers(movie);
  return releaseTime === null || releaseTime <= releaseCutoff(today);
}
