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
 * A per-element figure shown beside a chart's value (`stats-honest-averages`): an extra tooltip line
 * and an extra data-table column, e.g. the number of films behind an average.
 */
export interface ChartExtra {
  /** The data-table column header. */
  label: string;
  /** One value per chart element (label index); `null` = none. */
  values: readonly (number | null)[];
  /** Display format for the table and the default tooltip line; default `formatNumber`. */
  format?: (n: number) => string;
  /** The tooltip line; default "<label>: <format(n)>". */
  tooltip?: (n: number) => string;
}

/** The tooltip line of `extra` for element `index`, or null when it has no value there. */
export function extraTooltipLine(extra: ChartExtra, index: number): string | null {
  const v = numberOrNull(extra.values[index]);
  if (v === null) return null;
  if (extra.tooltip) return extra.tooltip(v);
  return `${extra.label}: ${(extra.format ?? formatNumber)(v)}`;
}

/** The "Films" extra for averages: "12 films" in the tooltip, the count in the table. */
/**
 * A wrapper's latest `extras` (`useLatest`), read inside its memoized table builder. A function so the
 * React Compiler doesn't take the ref read for a dependency of the builder (`preserve-manual-memoization`).
 */
export function extrasOf(latest: { readonly current: { extras?: readonly ChartExtra[] } }): readonly ChartExtra[] | undefined {
  return latest.current.extras;
}

/** Every extra's tooltip line for element `index` (a wrapper's `afterLabel`), unknown values left out. */
export function extraTooltipLines(extras: readonly ChartExtra[] | undefined, index: number): string[] {
  return (extras ?? []).map((e) => extraTooltipLine(e, index)).filter((l): l is string => l !== null);
}

export function filmsExtra(counts: readonly (number | null)[] | undefined): ChartExtra {
  return {
    label: 'Films',
    values: counts ?? [],
    tooltip: (n) => `${n.toLocaleString('en-US')} film${n === 1 ? '' : 's'}`,
  };
}

/**
 * Labels × datasets (bar, line, doughnut): one row per label, one column per
 * dataset, then one per extra. `format` is the chart's value formatter (display only); a missing
 * value shows "—".
 */
export function tableFromChartData(
  data: LabelledData, format: (n: number) => string = formatNumber, extras: readonly ChartExtra[] = [],
): ChartTable {
  const labels = (data.labels ?? []).map(String);
  const datasets = data.datasets;
  return {
    columns: [
      'Category',
      ...datasets.map((d, i) => d.label || (datasets.length > 1 ? `Series ${i + 1}` : 'Value')),
      ...extras.map((e) => e.label),
    ],
    rows: labels.map((label, i) => {
      const values = datasets.map((d) => numberOrNull(d.data[i]));
      const extraValues = extras.map((e) => numberOrNull(e.values[i]));
      return {
        label,
        values: [...values, ...extraValues],
        display: [
          ...values.map((v) => (v === null ? '—' : format(v))),
          ...extraValues.map((v, j) => (v === null ? '—' : (extras[j].format ?? formatNumber)(v))),
        ],
      };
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
