import type { Movie } from '../types/movie';
import { movieNumbers } from './movieNumbers';
import { getLanguageName } from './languages';
import { VOTE_BUCKETS } from './chartBuckets';
import {
  averagesBy, continuousYears, countIntoBuckets, coverage, qualifyingCategories, ratingPool, splitNames, topBy,
  CATEGORY_MINIMUM_NOTE, MIN_VOTES_FOR_RATING, type Coverage, type FigureSeries,
} from './statsHelpers';

// The Stats Ratings tab's figures (`stats-honest-averages`), computed once per scope; the tab only
// renders them. Unit-tested in `tests/unit/ratingsFigures.test.ts`.
//
// Category averages (genre, language) keep every rated film — few-vote regional cinema stays
// visible — but need `MIN_CATEGORY_FILMS` films per category (`qualifyingCategories`). Ordered axes
// (year) have no minimum; each point carries its film count instead.

const TOP_GENRES = 15;
const TOP_LANGUAGES = 15;

export interface ScatterPoint {
  name: string;
  /** Vote count. */
  x: number;
  /** Vote average. */
  y: number;
}

export interface RatingsFigures {
  voteDistribution: FigureSeries;
  genreAverages: FigureSeries;
  /** Labels are language names; `codes` holds the ISO code behind each label. */
  languageAverages: FigureSeries & { codes: string[] };
  yearAverages: FigureSeries;
  /**
   * `films[i]` is the film behind `points[i]`. `voteFloor` is the vote count below which a rating
   * isn't ranked (`MIN_VOTES_FOR_RATING` while `ratingPool`'s cutoff applies, else null): the
   * scatter shades that zone (`stats-film-clicks`).
   */
  scatter: { points: ScatterPoint[]; films: Movie[]; voteFloor: number | null; coverage: Coverage | null };
}

/** The scatter's coverage note while the vote band is drawn (the band label itself is canvas text). */
export const VOTE_BAND_NOTE = `Shaded: fewer than ${MIN_VOTES_FOR_RATING} votes.`;

const isRated = (m: Movie) => movieNumbers(m).vote !== null;
const round2 = (n: number) => Number(n.toFixed(2));

/** The coverage of a category ranking: rated films, plus a note when small categories were left out. */
function categoryCoverage(movies: Movie[], dropped: number): Coverage | null {
  return coverage(movies, isRated, 'rated', dropped > 0 ? CATEGORY_MINIMUM_NOTE : undefined);
}

export function ratingsFigures(movies: Movie[]): RatingsFigures {
  const ratedCoverage = coverage(movies, isRated, 'rated');
  const voteOf = (m: Movie) => movieNumbers(m).vote;

  // Vote 0 = unrated: skipped here, and excluded by the Movies vote filter, so counts match drill-downs.
  const votes = movies.map(voteOf).filter((v): v is number => v !== null);
  const voteDistribution: FigureSeries = {
    labels: VOTE_BUCKETS.map((b) => b.label),
    values: countIntoBuckets(votes, VOTE_BUCKETS),
    coverage: ratedCoverage,
  };

  const genres = qualifyingCategories(averagesBy(movies, (m) => splitNames(m.Genres), voteOf));
  const topGenres = topBy(genres.avgs, TOP_GENRES, (a) => a.avg);
  const genreAverages: FigureSeries = {
    labels: topGenres.map(([g]) => g),
    values: topGenres.map(([, { avg }]) => round2(avg)),
    counts: topGenres.map(([, { count }]) => count),
    coverage: categoryCoverage(movies, genres.dropped),
  };

  // A ranked bar (`stats-tabs-regroup`): the qualifying languages by average, highest first (code for
  // ties). Every bar is a real average: no blank-language "Unknown", no unrated-only language at 0.
  const languages = qualifyingCategories(averagesBy(movies, (m) => (m.Language ? [m.Language] : []), voteOf));
  const topLanguages = Object.entries(languages.avgs)
    .sort(([a, x], [b, y]) => y.avg - x.avg || a.localeCompare(b))
    .slice(0, TOP_LANGUAGES);
  const languageAverages = {
    labels: topLanguages.map(([code]) => getLanguageName(code)),
    codes: topLanguages.map(([code]) => code),
    values: topLanguages.map(([, { avg }]) => round2(avg)),
    counts: topLanguages.map(([, { count }]) => count),
    coverage: categoryCoverage(movies, languages.dropped),
  };

  // Every year from the first to the last with a rated release; years with none are `null` (the line
  // breaks there) with a count of 0.
  const byYear = averagesBy(movies, (m) => {
    const y = movieNumbers(m).year;
    return y === null ? [] : [String(y)];
  }, voteOf);
  const ratedYears = Object.keys(byYear).map(Number);
  const years = ratedYears.length ? continuousYears(Math.min(...ratedYears), Math.max(...ratedYears)) : [];
  const yearAverages: FigureSeries = {
    labels: years.map(String),
    values: years.map((y) => (byYear[y] ? round2(byYear[y].avg) : null)),
    counts: years.map((y) => byYear[y]?.count ?? 0),
    coverage: coverage(movies, (m) => isRated(m) && movieNumbers(m).year !== null, 'rated, with a release year'),
  };

  const hasPoint = (m: Movie) => {
    const { voteCount, vote } = movieNumbers(m);
    return voteCount !== null && voteCount > 0 && vote !== null;
  };
  const films = movies.filter(hasPoint);
  const points = films.map((m) => {
    const { voteCount, vote } = movieNumbers(m);
    return { name: m.Name, x: voteCount as number, y: vote as number };
  });

  const voteFloor = ratingPool(movies).cutoffApplied ? MIN_VOTES_FOR_RATING : null;

  return {
    voteDistribution,
    genreAverages,
    languageAverages,
    yearAverages,
    scatter: {
      points,
      films,
      voteFloor,
      coverage: coverage(movies, hasPoint, 'rated, with votes', voteFloor !== null ? VOTE_BAND_NOTE : undefined),
    },
  };
}
