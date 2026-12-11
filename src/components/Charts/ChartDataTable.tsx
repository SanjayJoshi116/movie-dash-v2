import React from 'react';
import { Button } from 'antd';
import { FONT_SIZE } from '../../utils/chartTheme';
import { usePrimaryPointerCoarse } from '../../hooks/usePrimaryPointerCoarse';
import { chartHint } from './chartHelpers';
import type { ChartTableSource } from './chartTitle';
import type { ChartTable } from './chartTable';

// The chart card's "Show data" parts (`stats-chart-data`, shared with the Dashboard by
// `dashboard-chart-access`): the toggle, the captioned table whose drillable rows are buttons doing
// what the chart element does, and the click hint. `ChartBlock` (Stats) and `MiniChartCard`
// (Dashboard) place them.

/** "Show data" / "Hide data", controlling the table region `controls`. */
export const ChartDataToggle: React.FC<{ open: boolean; onToggle: () => void; controls: string }> = ({ open, onToggle, controls }) => (
  <Button type="text" size="small" aria-expanded={open} aria-controls={controls} onClick={onToggle}>
    {open ? 'Hide data' : 'Show data'}
  </Button>
);

interface ChartDataTableProps {
  id: string;
  title: string;
  table: ChartTable;
  /** A second caption line (the chart's coverage). */
  note?: string;
  /** Dashboard cards: a shorter scroll region. */
  compact?: boolean;
}

/** The chart's figures as a real table: the keyboard and screen-reader route to them and to its clicks. */
export const ChartDataTable: React.FC<ChartDataTableProps> = ({ id, title, table, note, compact }) => {
  const drillable = (i: number) => table.isDrillable?.(i) ?? false;
  return (
    // Scrollable for long tables (the scatter lists every film); focusable so the keyboard can scroll it.
    <div
      id={id}
      className="chart-data-scroll"
      role="region"
      aria-label={`${title} data`}
      tabIndex={0}
      style={compact ? { maxHeight: 240 } : undefined}
    >
      <table className="chart-data-table">
        <caption>
          {title}
          {note && <span className="chart-data-caption-note">{note}</span>}
        </caption>
        <thead>
          <tr>{table.columns.map((c, i) => <th key={i} scope="col">{c}</th>)}</tr>
        </thead>
        <tbody>
          {table.rows.map((row, i) => (
            <tr key={`${row.label}-${i}`}>
              <th scope="row">
                {drillable(i) ? (
                  // The same action as clicking the chart element.
                  <button type="button" className="movie-name-button" onClick={() => table.drill?.(i)}>
                    {row.label}
                  </button>
                ) : row.label}
              </th>
              {row.display.map((d, j) => <td key={j}>{d}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

/** "Click a bar to see those movies" (or "Tap a bar twice…" on touch) for a clickable chart; nothing otherwise. */
export const ChartHint: React.FC<{ source: ChartTableSource | null }> = ({ source }) => {
  const coarse = usePrimaryPointerCoarse();
  if (!source?.click) return null;
  return (
    // --text-secondary, not antd's secondary text: that one is too faint on the light glass.
    <span style={{ display: 'block', color: 'var(--text-secondary)', fontSize: FONT_SIZE.label }}>
      {chartHint(source.click.noun, source.click.action, coarse)}
    </span>
  );
};
