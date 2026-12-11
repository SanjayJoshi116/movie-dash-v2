import React, { useCallback, useMemo } from 'react';
import { Bar } from 'react-chartjs-2';
import type { ChartData, ChartOptions } from 'chart.js';
import { useLatest } from '../../hooks/useLatest';
import { formatNumber, useClickHandlers, type ClickProps } from './chartHelpers';
import { chartInk } from '../../utils/chartTheme';
import { useChartA11yProps, useReportChartTable } from './chartTitle';
import { tableFromChartData } from './chartTable';

interface HorizontalBarChartProps extends ClickProps {
  data: ChartData<'bar'>;
  height?: number;
  isDark?: boolean;
  formatValue?: (n: number) => string;
}

const HorizontalBarChart: React.FC<HorizontalBarChartProps> = ({ data, height = 400, isDark = true, formatValue, onElementClick, isClickable }) => {
  const a11y = useChartA11yProps();
  const click = useClickHandlers({ onElementClick, isClickable });
  // Read at event time, so the options memo doesn't depend on the caller's function identity (B13).
  const latest = useLatest({ formatValue });
  const hasFormat = formatValue !== undefined;
  // The figures for the card's "Show data" table and CSV, shown with the chart's formatter — read at
  // build time too, so an inline formatter doesn't re-report the table every render (B291).
  useReportChartTable(useCallback(
    () => tableFromChartData(data, (v) => (latest.current.formatValue ?? formatNumber)(v)),
    [data, latest],
  ), { onElementClick, isClickable });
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
          },
        },
      },
      scales: {
        x: {
          grid: { color: gridColor },
          ticks: {
            color: tickColor,
            ...(hasFormat ? { callback: (value) => latest.current.formatValue?.(Number(value)) ?? String(value) } : {}),
          },
        },
        y: {
          grid: { display: false },
          ticks: { color: labelColor, font: { size: 11 } },
        },
      },
    };
  }, [isDark, click, hasFormat, latest]);

  return (
    <div style={{ height }}>
      <Bar {...a11y} data={data} options={options} />
    </div>
  );
};

export default HorizontalBarChart;
