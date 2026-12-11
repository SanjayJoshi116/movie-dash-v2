import type { Movie } from '../types/movie';
import { movieNumbers } from './movieNumbers';
import {
  averagesBy, coverage, groupByField, ratingPool, splitNames, topBy, topN, topNWithOther,
  MIN_VOTES_FOR_RATING, type Coverage, type FigureSeries,
} from './statsHelpers';

// The Stats People tab's figures (`stats-honest-averages`), computed once per scope; the tab only
// renders them. Unit-tested in `tests/unit/peopleFigures.test.ts`.

/** A person needs this many films that meet the rating rule to be ranked by average. */
export const MIN_FILMS = 2;
const TOP = 15;

export interface PeopleFigures {
  topActors: FigureSeries;
  topDirectors: FigureSeries;
  /** Movies per production company: 7 largest + "Other". */
  companies: Record<string, number>;
  ratedDirectors: FigureSeries;
  ratedActors: FigureSeries;
  /** Director × actor pairs with 2+ films together; `directors`/`actors` parallel to the labels. */
  pairs: FigureSeries & { directors: string[]; actors: string[] };
}

/** A pair needs this many films together to be listed. */
export const MIN_PAIR_FILMS = 2;

/**
 * Director × actor pairs (`stats-tabs-regroup`): each film counts once per distinct actor other than
 * its director (a director acting in their own film isn't a collaboration). Most films first; ties
 * keep the order first seen.
 */
function directorActorPairs(movies: Movie[]): PeopleFigures['pairs'] {
  const pairs = new Map<string, { director: string; actor: string; count: number }>();
  for (const m of movies) {
    const director = m.Director.trim();
    if (!director) continue;
    for (const actor of new Set(splitNames(m['Actors/Actresses']))) {
      if (actor === director) continue;
      const key = `${director}\u0000${actor}`;
      const entry = pairs.get(key) ?? { director, actor, count: 0 };
      entry.count += 1;
      pairs.set(key, entry);
    }
  }
  const top = [...pairs.values()]
    .filter((p) => p.count >= MIN_PAIR_FILMS)
    .sort((a, b) => b.count - a.count)
    .slice(0, TOP);
  return {
    labels: top.map((p) => `${p.director} × ${p.actor}`),
    values: top.map((p) => p.count),
    directors: top.map((p) => p.director),
    actors: top.map((p) => p.actor),
    coverage: null,
  };
}

const counts = (top: [string, number][]): FigureSeries => ({
  labels: top.map(([name]) => name),
  values: top.map(([, c]) => c),
  coverage: null,
});

/**
 * People ranked by average vote over the films that meet the vote rule (`ratingPool`: 50+ votes,
 * dropped for small catalogues), with at least `MIN_FILMS` such films each. An unrated film never
 * counts. A 10.0 from a single vote can't lift anyone.
 */
function ratedPeople(
  pool: readonly Movie[], keysOf: (m: Movie) => readonly string[], cover: Coverage | null,
): FigureSeries {
  const avgs = averagesBy([...pool], keysOf, (m) => movieNumbers(m).vote);
  const qualifying = Object.fromEntries(Object.entries(avgs).filter(([, { count }]) => count >= MIN_FILMS));
  const top = topBy(qualifying, TOP, (a) => a.avg);
  return {
    labels: top.map(([name]) => name),
    values: top.map(([, { avg }]) => Number(avg.toFixed(2))),
    counts: top.map(([, { count }]) => count),
    coverage: cover,
  };
}

export function peopleFigures(movies: Movie[]): PeopleFigures {
  const { pool, cutoffApplied } = ratingPool(movies);
  const inPool = new Set(pool);
  const ratedCoverage = coverage(
    movies,
    (m) => inPool.has(m) && movieNumbers(m).vote !== null,
    cutoffApplied ? `rated, with ${MIN_VOTES_FOR_RATING}+ votes` : 'rated',
  );
  return {
    topActors: counts(topN(groupByField(movies, 'Actors/Actresses'), TOP)),
    topDirectors: counts(topN(groupByField(movies, 'Director'), TOP)),
    companies: topNWithOther(groupByField(movies, 'Production Company')),
    ratedDirectors: ratedPeople(pool, (m) => (m.Director ? [m.Director] : []), ratedCoverage),
    ratedActors: ratedPeople(pool, (m) => splitNames(m['Actors/Actresses']), ratedCoverage),
    pairs: directorActorPairs(movies),
  };
}
