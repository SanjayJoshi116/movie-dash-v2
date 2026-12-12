import type { Movie } from '../types/movie';
import { movieNumbers } from './movieNumbers';

// Fields stored as comma-joined lists of full names (catalog-data-format spec) — a movie counts
// once toward each listed value, so a UK/US co-production adds to both countries rather than
// forming its own "United Kingdom, United States of America" bucket.
const MULTI_VALUED_FIELDS: ReadonlySet<keyof Movie> = new Set<keyof Movie>(['Genres', 'Actors/Actresses', 'Production Company', 'Production Country']);

/** The names in a comma-joined list cell, trimmed, blanks left out (`catalog-data-format`). */
export function splitNames(raw: string | undefined): string[] {
  return (raw ?? '').split(',').map((part) => part.trim()).filter((part) => part !== '');
}

// The per-name accumulators below use a `Map`, not a plain object: names come from the catalogue,
// and one like `constructor`, `toString` or `__proto__` would hit Object.prototype (B297).
// `Object.fromEntries` then defines every name as an own property, in first-seen order (JavaScript still lists integer-like names, e.g. years, first and ascending).

export function groupByField(movies: Movie[], field: keyof Movie): Record<string, number> {
  const counts = new Map<string, number>();
  const add = (key: string) => counts.set(key, (counts.get(key) ?? 0) + 1);
  if (MULTI_VALUED_FIELDS.has(field)) {
    movies.forEach((m) => splitNames(m[field]).forEach(add));
  } else {
    movies.forEach((m) => add(m[field] || 'Unknown'));
  }
  return Object.fromEntries(counts);
}

/** The `n` entries with the largest `score`, largest first (ties keep insertion order). */
export function topBy<T>(data: Record<string, T>, n: number, score: (value: T) => number): [string, T][] {
  return Object.entries(data).sort(([, a], [, b]) => score(b) - score(a)).slice(0, n);
}

/** The `n` largest counts, largest first (ties keep insertion order). */
export function topN(data: Record<string, number>, n: number): [string, number][] {
  return topBy(data, n, (v) => v);
}

/**
 * Average of `valueOf(movie)` per key: each movie counts toward every key `keysOf` returns, and a
 * `null` value (unknown, e.g. an unrated vote) is skipped entirely — it neither lowers an average
 * nor adds to `count`.
 */
export function averagesBy(
  movies: Movie[],
  keysOf: (m: Movie) => readonly string[],
  valueOf: (m: Movie) => number | null,
): Record<string, { avg: number; count: number }> {
  const sums = new Map<string, { sum: number; count: number }>();
  movies.forEach((m) => {
    const value = valueOf(m);
    if (value === null) return;
    keysOf(m).forEach((key) => {
      let entry = sums.get(key);
      if (!entry) sums.set(key, (entry = { sum: 0, count: 0 }));
      entry.sum += value;
      entry.count += 1;
    });
  });
  return Object.fromEntries([...sums].map(([k, { sum, count }]) => [k, { avg: sum / count, count }]));
}

/**
 * Median (and mean) of `valueOf(movie)` per key, like `averagesBy`: each movie counts toward every
 * key `keysOf` returns and a `null` value is skipped. An even count takes the mean of the two middle
 * values. For skewed figures such as revenue, where one blockbuster drags a mean far from the typical film.
 */
export function medianBy(
  movies: Movie[],
  keysOf: (m: Movie) => readonly string[],
  valueOf: (m: Movie) => number | null,
): Record<string, { median: number; mean: number; count: number }> {
  const values = new Map<string, number[]>();
  movies.forEach((m) => {
    const value = valueOf(m);
    if (value === null) return;
    keysOf(m).forEach((key) => {
      const list = values.get(key);
      if (list) list.push(value);
      else values.set(key, [value]);
    });
  });
  return Object.fromEntries([...values].map(([key, list]) => {
    const sorted = [...list].sort((a, b) => a - b);
    const mid = sorted.length >> 1;
    const median = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
    const mean = sorted.reduce((sum, v) => sum + v, 0) / sorted.length;
    return [key, { median, mean, count: sorted.length }];
  }));
}

// Category charts keep at most `n` named slices plus "Other", so with n ≤ 7 the 8-colour
// CHART_PALETTE never repeats within one chart.
export const MAX_NAMED_CATEGORIES = 7;

export function topNWithOther(data: Record<string, number>, n: number = MAX_NAMED_CATEGORIES): Record<string, number> {
  const sorted = Object.entries(data).sort(([, a], [, b]) => b - a);
  const result: Record<string, number> = Object.fromEntries(sorted.slice(0, n));
  const otherTotal = sorted.slice(n).reduce((sum, [, v]) => sum + v, 0);
  if (otherTotal > 0) result.Other = (result.Other ?? 0) + otherTotal;
  return result;
}

/** Labels that stand for "missing" or "many categories" — never drill-down targets. */
export function isDrillableLabel(label: string | undefined | null): label is string {
  return !!label && label !== 'Other' && label !== 'Unknown';
}

/** The chart label at `index` when it's a drill-down target, else null — for a chart's click handler and `isClickable`. */
export function drillableLabelAt(labels: readonly unknown[] | undefined, index: number): string | null {
  const label = labels?.[index];
  return typeof label === 'string' && isDrillableLabel(label) ? label : null;
}

/** Every year from `first` to `last` inclusive (empty when either is null), for continuous year axes with gaps kept. */
export function continuousYears(first: number | null, last: number | null): number[] {
  return first === null || last === null ? [] : Array.from({ length: last - first + 1 }, (_, i) => first + i);
}

// The value rules live in movieNumbers.ts (with the cached per-row `movieNumbers()`); re-exported here
// for existing callers.
export { parseVote, parseRevenue } from './movieNumbers';

/** Vote averages are stored with up to 3 decimals. */
export const VOTE_STEP = 0.001;
export const VOTE_MAX = 10;

// A 10/10 from a single vote shouldn't top a rating ranking. Tiny datasets (e.g. the template CSV)
// may have too few qualifying movies — then the cutoff is dropped so the ranking isn't empty.
export const MIN_VOTES_FOR_RATING = 50;
export const MIN_QUALIFYING_FOR_CUTOFF = 10;

/** The movies a "highest rated" ranking picks from (Stats explorer + Dashboard Top Rated share this rule). */
export function ratingPool(movies: Movie[]): { pool: Movie[]; cutoffApplied: boolean } {
  const qualifying = movies.filter(m => (movieNumbers(m).voteCount ?? 0) >= MIN_VOTES_FOR_RATING);
  return qualifying.length >= MIN_QUALIFYING_FOR_CUTOFF
    ? { pool: qualifying, cutoffApplied: true }
    : { pool: movies, cutoffApplied: false };
}

// ── Coverage and minimums (`stats-honest-averages`) ─────────────────────────
// A Stats chart that leaves out movies (unknown value, or outside its vote rule) says how many it
// stands on; a ranking by average leaves out categories with too few films.

/** How many movies in scope a chart is based on: "Based on <known> of <total> movies <what>". */
export interface Coverage {
  known: number;
  total: number;
  /** The condition, completing "movies …": "with known revenue", "rated, with 50+ votes". */
  what: string;
  /** A second sentence, e.g. that small categories were left out. */
  note?: string;
}

/** The coverage of a chart that keeps the movies `isKnown` accepts; `null` when none is left out and there's no note. */
export function coverage(movies: readonly Movie[], isKnown: (m: Movie) => boolean, what: string, note?: string): Coverage | null {
  const known = movies.reduce((n, m) => n + (isKnown(m) ? 1 : 0), 0);
  if (known === movies.length && !note) return null;
  return note ? { known, total: movies.length, what, note } : { known, total: movies.length, what };
}

/** The coverage as one line of text ("Based on 919 of 1,989 movies with known revenue"), then its note. */
export function coverageText(c: Coverage): string {
  const main = c.known === c.total
    ? ''
    : `Based on ${c.known.toLocaleString('en-US')} of ${c.total.toLocaleString('en-US')} movies ${c.what}`;
  if (!c.note) return main;
  return main ? `${main}. ${c.note}` : c.note;
}

/** A ranking by category average needs this many films with a known value per category… */
export const MIN_CATEGORY_FILMS = 5;
/** …unless fewer categories than this meet it (small catalogue, narrow scope): then all are kept. */
export const MIN_QUALIFYING_CATEGORIES = 3;
export const CATEGORY_MINIMUM_NOTE = `Categories with fewer than ${MIN_CATEGORY_FILMS} films are left out.`;

/**
 * The categories a ranking by average may show: those with at least `MIN_CATEGORY_FILMS` films when
 * at least `MIN_QUALIFYING_CATEGORIES` reach that, else all of them. `dropped` counts the categories
 * left out (0 when the minimum isn't applied).
 */
export function qualifyingCategories<T extends { count: number }>(
  avgs: Record<string, T>,
): { avgs: Record<string, T>; minimumApplied: boolean; dropped: number } {
  const entries = Object.entries(avgs);
  const kept = entries.filter(([, { count }]) => count >= MIN_CATEGORY_FILMS);
  if (kept.length < MIN_QUALIFYING_CATEGORIES) return { avgs, minimumApplied: false, dropped: 0 };
  return { avgs: Object.fromEntries(kept), minimumApplied: true, dropped: entries.length - kept.length };
}

/** One chart's figures: parallel labels and values, the films behind each value (averages), and its coverage. */
export interface FigureSeries {
  labels: string[];
  values: (number | null)[];
  /** Films behind each value, for averages ("12 films"). */
  counts?: number[];
  /** The film behind each label, for charts of films (`stats-film-clicks`): names repeat, so clicks open by object. */
  films?: Movie[];
  coverage: Coverage | null;
}

/** The `n` films `keep` accepts with the largest `value`, largest first (ties keep catalogue order). */
export function topFilms(movies: Movie[], keep: (m: Movie) => boolean, value: (m: Movie) => number, n: number): Movie[] {
  return movies.filter(keep).sort((a, b) => value(b) - value(a)).slice(0, n);
}

/** A chart of films: one bar per film, named by it, with the film kept for the click (`stats-film-clicks`). */
export function filmSeries(films: Movie[], value: (m: Movie) => number, cover: Coverage | null): FigureSeries {
  return { labels: films.map((m) => m.Name), values: films.map(value), films, coverage: cover };
}

// Largest first: [size, suffix, decimals].
const REVENUE_UNITS: readonly (readonly [number, string, number])[] = [
  [1_000_000_000, 'B', 1],
  [1_000_000, 'M', 1],
  [1_000, 'K', 0],
];

const formatInUnit = (n: number, [size, suffix, digits]: readonly [number, string, number]): string =>
  `$${(n / size).toFixed(digits)}${suffix}`;

// Used for aggregates, axis ticks, slider/chip bounds — so 0 is a real "$0", not "missing".
// Rounds first, then moves up a unit if the rounded value reaches 1000 (999,600 → $1.0M, not $1000K).
export function formatRevenue(n: number): string {
  if (!Number.isFinite(n)) return 'N/A';
  if (n < 0) return `-${formatRevenue(-n)}`;
  if (n === 0) return '$0';
  for (let i = 0; i < REVENUE_UNITS.length; i++) {
    const unit = REVENUE_UNITS[i];
    if (n < unit[0]) continue;
    const rounded = Number((n / unit[0]).toFixed(unit[2]));
    return rounded >= 1000 && i > 0 ? formatInUnit(n, REVENUE_UNITS[i - 1]) : formatInUnit(n, unit);
  }
  const whole = Math.round(n);
  return whole >= 1000 ? formatInUnit(n, REVENUE_UNITS[REVENUE_UNITS.length - 1]) : `$${whole}`;
}
