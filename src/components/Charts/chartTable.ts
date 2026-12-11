import type { ChartData } from 'chart.js';
import { escapeCsvField, sanitizeCsvValue } from '../../utils/csvEscape';
import { formatNumber } from './chartHelpers';

/** A heatmap cell (`MatrixChart`'s point shape; declared here so the unit tests' Node project needn't read a .tsx). */
export interface MatrixCell {
  x: string;
  y: string;
  v: number;
}

// A chart's figures as a table (`stats-chart-data`): what `ChartBlock`'s "Show data" table and its
// CSV download show. Built by the pure functions below (unit-tested in `tests/unit/chartTable.test.ts`)
// and reported by each chart wrapper through `useReportChartTable` (`chartTitle.ts`).

export interface ChartTableRow {
  label: string;
  /** Raw numbers, for the CSV; `null` = no value. */
  values: (number | null)[];
  /** As the chart's tooltips show them. */
  display: string[];
}

export interface ChartTable {
  /** Header cells: the category column first, then one per series. */
  columns: string[];
  rows: ChartTableRow[];
  /** Performs row `i`'s drill-down (the chart's own element click). Absent: no row drills down. */
  drill?: (rowIndex: number) => void;
  isDrillable?: (rowIndex: number) => boolean;
}

/** The part of a Chart.js `ChartData` (any labels × datasets type) a table needs. */
interface LabelledData {
  labels?: readonly unknown[];
  datasets: readonly { label?: string; data: readonly unknown[] }[];
}

const numberOrNull = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);

/**
 * Labels × datasets (bar, line, doughnut, polar area, radar): one row per label, one column per
 * dataset. `format` is the chart's value formatter (display only); a missing value shows "—".
 */
export function tableFromChartData(data: LabelledData, format: (n: number) => string = formatNumber): ChartTable {
  const labels = (data.labels ?? []).map(String);
  const datasets = data.datasets;
  return {
    columns: ['Category', ...datasets.map((d, i) => d.label || (datasets.length > 1 ? `Series ${i + 1}` : 'Value'))],
    rows: labels.map((label, i) => {
      const values = datasets.map((d) => numberOrNull(d.data[i]));
      return { label, values, display: values.map((v) => (v === null ? '—' : format(v))) };
    }),
  };
}

/** One row per plotted point (a film), named by `pointLabels`, with both axis values. */
export function tableFromScatter(
  data: ChartData<'scatter'>, pointLabels: readonly string[] | undefined, xLabel = 'x', yLabel = 'y',
): ChartTable {
  const points = (data.datasets[0]?.data ?? []) as unknown[];
  return {
    columns: ['Movie', xLabel, yLabel],
    rows: points.map((p, i) => {
      const point = (p ?? {}) as { x?: unknown; y?: unknown };
      const values = [numberOrNull(point.x), numberOrNull(point.y)];
      return { label: pointLabels?.[i] ?? `#${i + 1}`, values, display: values.map(formatNumber) };
    }),
  };
}

/** A heatmap as its grid: one row per y label, one column per x label, cells shown by `format`. */
export function tableFromMatrix(
  points: readonly MatrixCell[], xLabels: readonly string[], yLabels: readonly string[],
  format: (point: MatrixCell) => string = (p) => formatNumber(p.v),
): ChartTable {
  const byCell = new Map(points.map((p) => [`${p.y}\u0000${p.x}`, p]));
  return {
    columns: ['Category', ...xLabels],
    rows: yLabels.map((y) => {
      const cells = xLabels.map((x) => byCell.get(`${y}\u0000${x}`));
      return {
        label: y,
        values: cells.map((c) => (c ? c.v : null)),
        display: cells.map((c) => (c ? format(c) : '—')),
      };
    }),
  };
}

/**
 * The table as CSV text (no BOM): the header, then each row's label and raw values (blank for
 * none). Text cells are formula-guarded like the Movies export; numbers are written as they are.
 */
export function chartTableToCsv(table: ChartTable): string {
  const text = (v: string) => escapeCsvField(sanitizeCsvValue(v));
  const lines = [
    table.columns.map(text).join(','),
    ...table.rows.map((r) => [text(r.label), ...r.values.map((v) => (v === null ? '' : String(v)))].join(',')),
  ];
  return lines.join('\n');
}
