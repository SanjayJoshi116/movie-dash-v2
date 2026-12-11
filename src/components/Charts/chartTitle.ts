import { createContext, useContext, useLayoutEffect, useMemo } from 'react';
import { useLatest } from '../../hooks/useLatest';
import type { ChartTable } from './chartTable';
import type { ClickProps } from './chartHelpers';

/**
 * The title of the card a chart sits in (`ChartBlock`, Dashboard's `MiniChartCard`). Every chart
 * wrapper reads it through `useChartA11yProps()` and gives its `<canvas>` `role="img"` plus that
 * title as its accessible name, so a screen reader announces each chart (axe `role-img-alt`, B228).
 */
export const ChartTitleContext = createContext<string | null>(null);

/** Props for a chart's canvas: `role="img"` named by the enclosing card's title. */
export function useChartA11yProps(): { role: 'img'; 'aria-label': string } {
  const title = useContext(ChartTitleContext);
  return { role: 'img', 'aria-label': title ?? 'Chart' };
}

/**
 * A chart's figures, built on demand: `ChartBlock` calls `build()` only when "Show data" is open
 * or the CSV is downloaded, so a chart nobody reads builds no table (the scatter has a row per film).
 */
export interface ChartTableSource {
  build: () => ChartTable;
}

/**
 * Where a chart reports its figures (`stats-chart-data`): `ChartBlock` provides a setter and renders
 * the "Show data" table and CSV from it. Outside a `ChartBlock` (the Dashboard) there is none.
 */
export const ChartTableContext = createContext<((source: ChartTableSource | null) => void) | null>(null);

/**
 * Reports `build` (a `useCallback` of the caller's data) to the enclosing `ChartBlock`, with the
 * chart's own drill-down attached when it has one: row `i` is chart element `i`, so a row drills
 * down exactly as a click on that element. Callbacks are read at call time (useLatest), like the
 * chart's click.
 */
export function useReportChartTable(build: () => ChartTable, click: ClickProps = {}): void {
  const report = useContext(ChartTableContext);
  const latest = useLatest(click);
  const clickable = click.onElementClick !== undefined;
  const source = useMemo<ChartTableSource>(() => ({
    build: clickable
      ? () => ({
        ...build(),
        drill: (i) => latest.current.onElementClick?.(i),
        isDrillable: (i) => latest.current.isClickable?.(i) ?? true,
      })
      : build,
  }), [build, clickable, latest]);
  useLayoutEffect(() => {
    if (!report) return;
    report(source);
    return () => report(null);
  }, [report, source]);
}

/**
 * The Stats scope as one line ("1990–1999 · 312 movies · Genre: Drama"), drawn under the title of an
 * exported chart PNG. Provided by `Stats.tsx`; without it only the title is drawn.
 */
export const StatsScopeLabelContext = createContext<string | null>(null);
