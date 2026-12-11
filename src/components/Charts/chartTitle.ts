import { createContext, useContext, useId, useLayoutEffect, useMemo, useState } from 'react';
import { useLatest } from '../../hooks/useLatest';
import type { ChartTable } from './chartTable';
import type { ClickAction, ClickNoun, ClickProps } from './chartHelpers';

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
  /** Set when the chart's elements can be activated: what they are and what they do (the card's hint). */
  click?: { noun: ClickNoun; action: ClickAction };
}

/**
 * Where a chart reports its figures (`stats-chart-data`): `ChartBlock` (Stats) and Dashboard's
 * `MiniChartCard` provide a setter and render the "Show data" table (and, on Stats, the CSV) from it.
 */
export const ChartTableContext = createContext<((source: ChartTableSource | null) => void) | null>(null);

/**
 * Reports `build` (a `useCallback` of the caller's data) to the enclosing `ChartBlock`, with the
 * chart's own drill-down attached when it has one: row `i` is chart element `i`, so a row drills
 * down exactly as a click on that element. A clickable chart also reports its element `noun` and
 * `click.clickAction` for the card's hint (`dashboard-chart-access`). Callbacks are read at call
 * time (useLatest), like the chart's click.
 */
export function useReportChartTable(
  build: () => ChartTable, click: ClickProps = {}, noun: ClickNoun = 'bar', rowsDrill = true,
): void {
  const report = useContext(ChartTableContext);
  const latest = useLatest(click);
  const clickable = click.onElementClick !== undefined;
  const action = click.clickAction ?? 'drill';
  // `rowsDrill` false: the chart is clickable (so the card shows a hint) but its table rows aren't
  // its elements (the heatmap's rows are genres, its elements cells).
  const source = useMemo<ChartTableSource>(() => (clickable
    ? {
      build: !rowsDrill ? build : () => ({
        ...build(),
        drill: (i) => latest.current.onElementClick?.(i),
        isDrillable: (i) => latest.current.isClickable?.(i) ?? true,
      }),
      click: { noun, action },
    }
    : { build }), [build, clickable, latest, noun, action, rowsDrill]);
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
/**
 * A chart card's "Show data" state (`ChartBlock`, Dashboard's `MiniChartCard`): the reported source
 * (`setSource` goes to `ChartTableContext`), whether the table is open, the table itself — built only
 * while open (the scatter has a row per film) — and the id the toggle's `aria-controls` names.
 */
export function useChartDataPanel() {
  const [source, setSource] = useState<ChartTableSource | null>(null);
  const [showData, setShowData] = useState(false);
  const table = useMemo(() => (showData && source ? source.build() : null), [showData, source]);
  const tableId = useId();
  const toggleData = () => setShowData((v) => !v);
  return { source, setSource, showData, toggleData, table, tableId };
}

export const StatsScopeLabelContext = createContext<string | null>(null);
