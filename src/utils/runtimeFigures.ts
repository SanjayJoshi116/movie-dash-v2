import type { Movie } from '../types/movie';
import { movieNumbers } from './movieNumbers';
import { RUNTIME_BUCKETS } from './chartBuckets';
import { averagesBy, bucketIndexOf, countIntoBuckets, coverage, filmSeries, topFilms, type FigureSeries } from './statsHelpers';

// The Stats Runtime tab's figures (`stats-honest-averages`), computed once per scope; the tab only
// renders them. Unit-tested in `tests/unit/runtimeFigures.test.ts`. Runtime ≤ 0 is unknown (null
// in `movieNumbers`) and is left out everywhere, so "< 60 min" counts what its drill-down lists (B119).

const LONGEST = 50;

export interface RuntimeFigures {
  /** Movies per `RUNTIME_BUCKETS` bucket: the same buckets as the drill-down (`bucketToRange`). */
  distribution: FigureSeries;
  longest: FigureSeries;
  /** Average vote per `RUNTIME_BUCKETS` bucket; a bucket with no rated film is `null`, never 0. */
  voteByRuntime: FigureSeries;
  runtimeByDecade: FigureSeries;
}

const runtimeOf = (m: Movie) => movieNumbers(m).runtime;
const hasRuntime = (m: Movie) => runtimeOf(m) !== null;

export function runtimeFigures(movies: Movie[]): RuntimeFigures {
  const runtime = (m: Movie) => runtimeOf(m) ?? 0;
  const longest = filmSeries(topFilms(movies, hasRuntime, runtime, LONGEST), runtime, coverage(movies, hasRuntime, 'with known runtime'));

  const byBucket = averagesBy(movies, (m) => {
    const r = runtimeOf(m);
    const i = r !== null ? bucketIndexOf(r, RUNTIME_BUCKETS) : -1;
    return i >= 0 ? [RUNTIME_BUCKETS[i].label] : [];
  }, (m) => movieNumbers(m).vote);
  const voteByRuntime: FigureSeries = {
    labels: RUNTIME_BUCKETS.map((b) => b.label),
    values: RUNTIME_BUCKETS.map((b) => (byBucket[b.label] ? Number(byBucket[b.label].avg.toFixed(2)) : null)),
    counts: RUNTIME_BUCKETS.map((b) => byBucket[b.label]?.count ?? 0),
    coverage: coverage(movies, (m) => hasRuntime(m) && movieNumbers(m).vote !== null, 'rated, with known runtime'),
  };

  const byDecade = averagesBy(movies, (m) => {
    const y = movieNumbers(m).year;
    return y === null ? [] : [`${Math.floor(y / 10) * 10}s`];
  }, runtimeOf);
  const decades = Object.entries(byDecade).sort(([a], [b]) => parseInt(a, 10) - parseInt(b, 10));
  const runtimeByDecade: FigureSeries = {
    labels: decades.map(([d]) => d),
    values: decades.map(([, { avg }]) => Math.round(avg)),
    counts: decades.map(([, { count }]) => count),
    coverage: coverage(movies, (m) => hasRuntime(m) && movieNumbers(m).year !== null, 'with known runtime and year'),
  };

  const runtimes = movies.map(runtimeOf).filter((r): r is number => r !== null);
  const distribution: FigureSeries = {
    labels: RUNTIME_BUCKETS.map((b) => b.label),
    values: countIntoBuckets(runtimes, RUNTIME_BUCKETS),
    coverage: longest.coverage,
  };

  return {
    distribution,
    longest,
    voteByRuntime,
    runtimeByDecade,
  };
}
