import type { ChartData } from 'chart.js';
import { CHART_PALETTE, OTHER_COLOR } from './chartTheme';
import { isDrillableLabel, type FigureSeries } from './statsHelpers';

// Chart.js datasets built from the Stats/Dashboard figures. Kept apart from the pure aggregation
// helpers in statsHelpers.ts, which then need no palette (`stats-helpers-tidy`).

/** One bar dataset from a `FigureSeries` (a `null` value is a gap, which Chart.js skips). */
export function bars(series: FigureSeries, label: string, color: string): ChartData<'bar', (number | null)[]> {
  return { labels: series.labels, datasets: [{ label, data: series.values, backgroundColor: color }] };
}

/**
 * A doughnut of named categories: they take palette slots in order, while "Other"/"Unknown" (the
 * labels that aren't drill-down targets) take the theme's neutral `OTHER_COLOR`, so the remainder
 * never looks like one more category (`chart-palette-validated`).
 */
export function makeDoughnut(data: Record<string, number>, label: string, isDark: boolean): ChartData<'doughnut'> {
  const labels = Object.keys(data);
  let slot = 0;
  const backgroundColor = labels.map((l) =>
    isDrillableLabel(l) ? CHART_PALETTE[slot++ % CHART_PALETTE.length] : OTHER_COLOR[isDark ? 'dark' : 'light']);
  return { labels, datasets: [{ label, data: Object.values(data), backgroundColor }] };
}
