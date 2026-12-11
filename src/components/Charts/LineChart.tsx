import React, { useCallback, useMemo, useRef } from 'react';
import { useLatest } from '../../hooks/useLatest';
import { Line } from 'react-chartjs-2';
import type { Chart as ChartJS, ChartData, ChartOptions, TooltipItem } from 'chart.js';
import { useClickHandlers, type ClickProps } from './chartHelpers';
import { chartInk } from '../../utils/chartTheme';
import { useChartA11yProps, useReportChartTable } from './chartTitle';
import { useChartRegistry } from './chartRegistry';
import { extraTooltipLines, extrasOf, tableFromChartData, type ChartExtra } from './chartTable';

interface LineChartProps extends ClickProps {
  data: ChartData<'line'>;
  isDark?: boolean;
  /** Per-element figures shown as tooltip lines and data-table columns (e.g. the films behind an average). */
  extras?: readonly ChartExtra[];
}

const LineChart: React.FC<LineChartProps> = ({ data, isDark = true, extras, onElementClick, isClickable, clickAction }) => {
  const a11y = useChartA11yProps();
  // Dev-only: e2e reads exact element positions from the instance (`chart-test-registry`).
  const chartRef = useRef<ChartJS<'line'>>(null);
  useChartRegistry(chartRef);
  // The figures for the card's "Show data" table and CSV; a row drills down like its element.
  // Extras are read at call time (useLatest), so inline arrays don't re-report or rebuild the options.
  const latest = useLatest({ extras });
  const hasExtras = extras !== undefined && extras.length > 0;
  useReportChartTable(useCallback(() => tableFromChartData(data, undefined, extrasOf(latest)), [data, latest]), { onElementClick, isClickable, clickAction }, 'point');
  const click = useClickHandlers({ onElementClick, isClickable });
  // A legend with one entry only lets the user hide all the data (B142).
  const multiSeries = data.datasets.length > 1;

  const options: ChartOptions<'line'> = useMemo(() => {
    const { text: textColor, grid: gridColor, tick: tickColor } = chartInk(isDark);

    return {
      responsive: true,
      maintainAspectRatio: false,
      // Hovering anywhere over a year's column targets that year, instead of an 8 px circle
      // around the point (B139). onClick/onHover get the same element list, so cursor = click.
      interaction: { mode: 'index' as const, intersect: false },
      ...click,
      plugins: {
        ...(hasExtras ? {
          tooltip: {
            callbacks: {
              afterLabel: (ctx: TooltipItem<'line'>) => extraTooltipLines(latest.current.extras, ctx.dataIndex),
            },
          },
        } : {}),
        legend: {
          display: multiSeries,
          position: 'bottom' as const,
          labels: {
            color: textColor,
            font: { size: 12 },
            padding: 20,
          },
        },
      },
      scales: {
        x: {
          grid: { color: gridColor },
          ticks: { color: tickColor },
        },
        y: {
          grid: { color: gridColor },
          ticks: { color: tickColor },
        },
      },
      elements: {
        // Monotone: smooth, but never above or below neighbouring points (B140).
        line: { tension: 0.4, cubicInterpolationMode: 'monotone' as const },
        point: { radius: 3, hoverRadius: 6 },
      },
    };
  }, [isDark, click, multiSeries, hasExtras, latest]);

  return <Line ref={chartRef} {...a11y} data={data} options={options} />;
};

export default LineChart;
