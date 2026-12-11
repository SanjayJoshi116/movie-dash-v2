import type { Movie } from '../types/movie';
import { movieNumbers } from './movieNumbers';
import { splitNames } from './statsHelpers';

// The Stats Explore Decade × Genre heatmap's figures (`stats-explore-tab`). Pure, unit-tested in
// `tests/unit/heatmap.test.ts`.

export type HeatmapMode = 'count' | 'decade' | 'genre';

export interface DecadeGenreMatrix {
  /** Decade starts (1990, 2000…), ascending: every decade with a dated movie. */
  decades: number[];
  genres: string[];
  /** `counts[d][g]`: movies of decade `d` with genre `g`. */
  counts: number[][];
  /** Every dated movie of the decade, whatever its genres (so a share is "of that decade's films"). */
  decadeTotals: number[];
  /** The genre's dated movies (undated ones have no cell). */
  genreTotals: number[];
}

const decadeOf = (year: number): number => Math.floor(year / 10) * 10;

export function decadeGenreMatrix(movies: readonly Movie[], genres: readonly string[]): DecadeGenreMatrix {
  const dated = movies
    .map((m) => ({ m, year: movieNumbers(m).year }))
    .filter((e): e is { m: Movie; year: number } => e.year !== null);
  const decades = [...new Set(dated.map((e) => decadeOf(e.year)))].sort((a, b) => a - b);
  const counts = decades.map(() => genres.map(() => 0));
  const decadeTotals = decades.map(() => 0);
  const genreTotals = genres.map(() => 0);
  for (const { m, year } of dated) {
    const d = decades.indexOf(decadeOf(year));
    decadeTotals[d]++;
    for (const name of new Set(splitNames(m.Genres))) {
      const g = genres.indexOf(name);
      if (g === -1) continue;
      counts[d][g]++;
      genreTotals[g]++;
    }
  }
  return { decades, genres: [...genres], counts, decadeTotals, genreTotals };
}

/** A cell's shown value: the count, or its percentage of the decade's or the genre's movies (0 for a 0 total). */
export function cellValue(mode: HeatmapMode, matrix: DecadeGenreMatrix, d: number, g: number): number {
  const count = matrix.counts[d][g];
  if (mode === 'count') return count;
  const total = mode === 'decade' ? matrix.decadeTotals[d] : matrix.genreTotals[g];
  return total === 0 ? 0 : (count / total) * 100;
}

/** "14 movies", "23% of the 1990s", "8% of Drama films". */
export function formatCell(mode: HeatmapMode, value: number, decade: number, genre: string): string {
  if (mode === 'count') return `${value.toLocaleString('en-US')} ${value === 1 ? 'movie' : 'movies'}`;
  const pct = `${Math.round(value)}%`;
  return mode === 'decade' ? `${pct} of the ${decade}s` : `${pct} of ${genre} films`;
}

/** The value written inside a cell (`chart-readability`): "14" or "23%". */
export function cellShortText(mode: HeatmapMode, value: number): string {
  return mode === 'count' ? value.toLocaleString('en-US') : `${Math.round(value)}%`;
}

/** A key end label in the mode's unit: "120 movies", "1 movie", "38%". */
export function keyLabel(mode: HeatmapMode, value: number): string {
  if (mode === 'count') return `${value.toLocaleString('en-US')} ${value === 1 ? 'movie' : 'movies'}`;
  return `${Math.round(value)}%`;
}

/** The lowest and highest non-zero values shown (the ramp's ends), or null when every cell is empty. */
export function shownRange(values: readonly number[]): { min: number; max: number } | null {
  const shown = values.filter((v) => v > 0);
  return shown.length ? { min: Math.min(...shown), max: Math.max(...shown) } : null;
}
