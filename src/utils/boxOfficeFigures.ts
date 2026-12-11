import type { Movie } from '../types/movie';
import { movieNumbers } from './movieNumbers';
import {
  coverage, filmSeries, medianBy, qualifyingCategories, splitNames, topBy, topFilms, CATEGORY_MINIMUM_NOTE, type Coverage, type FigureSeries,
} from './statsHelpers';
import type { ScatterPoint } from './ratingsFigures';

// The Stats Box Office tab's figures (`stats-honest-averages`), computed once per scope; the tab only
// renders them. Unit-tested in `tests/unit/boxOfficeFigures.test.ts`. Revenue/budget ≤ 0 is unknown
// (null in `movieNumbers`) and is left out everywhere.

/** ROI is ranked only for budgets this large: tiny (often bogus) budgets give absurd ratios. */
export const MIN_BUDGET_FOR_ROI = 100_000;
const TOP = 20;
const TOP_GENRES = 15;

export interface BoxOfficeFigures {
  topGross: FigureSeries;
  topBudget: FigureSeries;
  /** Profit = revenue − budget; values may be negative. */
  topProfit: FigureSeries;
  /** ROI = revenue / budget, 2 decimals. */
  topRoi: FigureSeries;
  /** The largest losses (budget ≥ $100K), largest first; values are negative. Empty when none lost money. */
  flops: FigureSeries;
  /** One point per film with both known: x = budget, y = revenue. */
  budgetRevenue: { points: ScatterPoint[]; films: Movie[]; coverage: Coverage | null };
  /** Median revenue per genre; `means` parallel to the labels. */
  genreRevenue: FigureSeries & { means: number[] };
}

/** The scatter's reference lines (revenue = ratio × budget), named in its coverage note for readers of the table. */
export const BUDGET_GUIDES = [
  { ratio: 1, label: 'Break-even' },
  { ratio: 2.5, label: '2.5× budget' },
] as const;
export const BUDGET_GUIDES_NOTE = 'Lines: break-even and 2.5× budget.';

const revenueOf = (m: Movie) => movieNumbers(m).revenue;
const budgetOf = (m: Movie) => movieNumbers(m).budget;
const hasRevenue = (m: Movie) => revenueOf(m) !== null;
const hasBudget = (m: Movie) => budgetOf(m) !== null;
const hasBoth = (m: Movie) => hasRevenue(m) && hasBudget(m);
const roiEligible = (m: Movie) => hasRevenue(m) && (budgetOf(m) ?? 0) >= MIN_BUDGET_FOR_ROI;

export function boxOfficeFigures(movies: Movie[]): BoxOfficeFigures {
  const revenue = (m: Movie) => revenueOf(m) ?? 0;
  const budget = (m: Movie) => budgetOf(m) ?? 0;
  const profit = (m: Movie) => revenue(m) - budget(m);
  const roi = (m: Movie) => Number((revenue(m) / budget(m)).toFixed(2));
  const bothCoverage = coverage(movies, hasBoth, 'with known revenue and budget');
  const roiCoverage = coverage(movies, roiEligible, `with known revenue and a budget of $${MIN_BUDGET_FOR_ROI / 1000}K+`);

  // Median, not mean: one blockbuster drags a genre's mean far from its typical film.
  const genres = qualifyingCategories(medianBy(movies, (m) => splitNames(m.Genres), revenueOf));
  const topGenres = topBy(genres.avgs, TOP_GENRES, (a) => a.median);

  // Loss-makers only, among budgets large enough to mean something (as for ROI).
  const flopFilms = topFilms(movies, (m) => roiEligible(m) && profit(m) < 0, (m) => -profit(m), TOP);

  const bothFilms = movies.filter(hasBoth);

  return {
    topGross: filmSeries(topFilms(movies, hasRevenue, revenue, TOP), revenue, coverage(movies, hasRevenue, 'with known revenue')),
    topBudget: filmSeries(topFilms(movies, hasBudget, budget, TOP), budget, coverage(movies, hasBudget, 'with known budget')),
    topProfit: filmSeries(topFilms(movies, hasBoth, profit, TOP), profit, bothCoverage),
    topRoi: filmSeries(
      topFilms(movies, roiEligible, (m) => revenue(m) / budget(m), TOP),
      roi,
      roiCoverage,
    ),
    flops: filmSeries(flopFilms, profit, roiCoverage),
    budgetRevenue: {
      points: bothFilms.map((m) => ({ name: m.Name, x: budget(m), y: revenue(m) })),
      films: bothFilms,
      coverage: coverage(movies, hasBoth, 'with known revenue and budget', BUDGET_GUIDES_NOTE),
    },
    genreRevenue: {
      labels: topGenres.map(([g]) => g),
      values: topGenres.map(([, { median }]) => median),
      means: topGenres.map(([, { mean }]) => mean),
      counts: topGenres.map(([, { count }]) => count),
      coverage: coverage(movies, hasRevenue, 'with known revenue', genres.dropped > 0 ? CATEGORY_MINIMUM_NOTE : undefined),
    },
  };
}
