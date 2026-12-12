import React, { useCallback, useMemo, useRef } from 'react';
import { Bar } from 'react-chartjs-2';
import type { Chart as ChartJS, ChartData, ChartOptions } from 'chart.js';
import { useLatest } from '../../hooks/useLatest';
import { formatNumber, truncateLabel, useClickHandlers, type ClickProps } from './chartHelpers';
import { chartInk } from '../../utils/chartTheme';
import { useChartA11yProps, useReportChartTable } from './chartTitle';
import { useChartRegistry } from './chartRegistry';
import { extraTooltipLines, extrasOf, tableFromChartData, type ChartExtra } from './chartTable';

/** The height that names every bar: 22 px per bar plus the axis, at least 240 px. */
const autoBarHeight = (bars: number): number => Math.max(240, bars * 22 + 48);

interface HorizontalBarChartProps extends ClickProps {
  data: ChartData<'bar'>;
  /** Fixed height; none = `autoBarHeight(labels)`, so every bar gets its label (`chart-readability`). */
  height?: number;
  isDark?: boolean;
  formatValue?: (n: number) => string;
  /** Per-bar figures shown as tooltip lines and data-table columns (e.g. the films behind an average). */
  extras?: readonly ChartExtra[];
  /** The value axis counts films: it starts at zero and ticks whole numbers only (B319). */
  countAxis?: boolean;
}

const HorizontalBarChart: React.FC<HorizontalBarChartProps> = ({ data, height, isDark = true, formatValue, extras, countAxis = false, onElementClick, isClickable, clickAction }) => {
  const a11y = useChartA11yProps();
  // Dev-only: e2e reads exact element positions from the instance (`chart-test-registry`).
  const chartRef = useRef<ChartJS<'bar'>>(null);
  useChartRegistry(chartRef);
  const click = useClickHandlers({ onElementClick, isClickable });
  // Read at event time, so the options memo doesn't depend on the caller's function identity (B13).
  const latest = useLatest({ formatValue, extras });
  const hasFormat = formatValue !== undefined;
  const hasExtras = extras !== undefined && extras.length > 0;
  // The figures for the card's "Show data" table and CSV, shown with the chart's formatter — read at
  // build time too, so an inline formatter doesn't re-report the table every render (B291).
  useReportChartTable(useCallback(
    () => tableFromChartData(data, (v) => (latest.current.formatValue ?? formatNumber)(v), extrasOf(latest)),
    [data, latest],
  ), { onElementClick, isClickable, clickAction }, 'bar');
  const options: ChartOptions<'bar'> = useMemo(() => {
    const { grid: gridColor, tick: tickColor, text: labelColor } = chartInk(isDark);

    return {
      indexAxis: 'y' as const,
      responsive: true,
      maintainAspectRatio: false,
      ...click,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx) => {
              const format = latest.current.formatValue;
              // A null/non-number value shows "—" instead of throwing inside the callback.
              if (format && typeof ctx.raw === 'number') return ` ${format(ctx.raw)}`;
              return ` ${formatNumber(ctx.raw)}`;
            },
            ...(hasExtras ? {
              afterLabel: (ctx) => extraTooltipLines(latest.current.extras, ctx.dataIndex),
            } : {}),
          },
        },
      },
      scales: {
        x: {
          grid: { color: gridColor },
          // Only set for counts: an explicit false would override the bar controller's own zero baseline.
          ...(countAxis ? { beginAtZero: true } : {}),
          ticks: {
            color: tickColor,
            precision: countAxis ? 0 : undefined,
            ...(hasFormat ? { callback: (value) => latest.current.formatValue?.(Number(value)) ?? String(value) } : {}),
          },
        },
        y: {
          grid: { display: false },
          ticks: {
            color: labelColor,
            font: { size: 11 },
            // Every bar labelled (Chart.js would drop labels that don't fit); long names shortened. The
            // tooltip title is the full label (Chart.js takes it from the data, not the tick).
            autoSkip: false,
            callback(value) {
              return truncateLabel(String(this.getLabelForValue(Number(value))));
            },
          },
        },
      },
    };
  }, [isDark, click, hasFormat, hasExtras, latest, countAxis]);

  return (
    <div style={{ height: height ?? autoBarHeight(data.labels?.length ?? 0) }}>
      <Bar ref={chartRef} {...a11y} data={data} options={options} />
    </div>
  );
};

export default HorizontalBarChart;
