import React, { useCallback, useMemo } from 'react';
import { Chart } from 'react-chartjs-2';
import { Chart as ChartJS } from 'chart.js';
import type { TooltipItem, ChartData, ChartOptions } from 'chart.js';
import { MatrixController, MatrixElement } from 'chartjs-chart-matrix';
import { CHART_PRIMARY, withAlpha, chartInk } from '../../utils/chartTheme';
import { useChartA11yProps, useReportChartTable } from './chartTitle';
import { tableFromMatrix } from './chartTable';
import { formatNumber, useClickHandlers, type ClickProps } from './chartHelpers';
import { useLatest } from '../../hooks/useLatest';

ChartJS.register(MatrixController, MatrixElement);

export interface MatrixDataPoint {
  x: string;
  y: string;
  /** The shown value: drives the cell colour and the default tooltip. */
  v: number;
}

interface ScriptableCtx {
  raw: MatrixDataPoint;
  chart: { chartArea: { width: number; height: number } };
}

interface MatrixChartProps extends ClickProps {
  data: MatrixDataPoint[];
  /** Tooltip and data-table text for a cell (`index` = its data index); default "Movies: <v>" /
   *  the number. Read at call time (useLatest), so an inline arrow is fine. */
  formatValue?: (point: MatrixDataPoint, index: number) => string;
  xLabels: string[];
  yLabels: string[];
  height?: number;
  isDark?: boolean;
}

const MatrixChart: React.FC<MatrixChartProps> = ({
  data, xLabels, yLabels, height = 400, isDark = true, onElementClick, isClickable, formatValue,
}) => {
  const a11y = useChartA11yProps();
  // The click index is the flat data index (Chart.js's element index in the one dataset).
  const click = useClickHandlers({ onElementClick, isClickable });
  const latestFormat = useLatest(formatValue);
  // The grid as a table for the card's "Show data" and CSV; cells aren't drill-downs there (a cell
  // is a row × column pair), so no click is attached.
  useReportChartTable(useCallback(() => {
    const indexOf = new Map(data.map((p, i) => [p, i]));
    return tableFromMatrix(data, xLabels, yLabels, (p) => {
      const format = latestFormat.current;
      return format ? format(p, indexOf.get(p) ?? -1) : formatNumber(p.v);
    });
  }, [data, xLabels, yLabels, latestFormat]));
  const chartData = useMemo(() => {
    const maxVal = Math.max(...data.map(d => d.v), 1);
    const borderColor = isDark ? 'rgba(255,255,255,0.08)' : withAlpha(CHART_PRIMARY, 0.25);

    return {
      datasets: [
        {
          label: 'Movies',
          data,
          backgroundColor: (ctx: ScriptableCtx) => {
            const v = ctx.raw?.v ?? 0;
            const alpha = 0.1 + (v / maxVal) * 0.85;
            return withAlpha(CHART_PRIMARY, alpha);
          },
          borderColor,
          borderWidth: 1,
          width: (ctx: ScriptableCtx) => {
            const area = ctx.chart?.chartArea;
            return area ? (area.width / xLabels.length) - 2 : 30;
          },
          height: (ctx: ScriptableCtx) => {
            const area = ctx.chart?.chartArea;
            return area ? (area.height / yLabels.length) - 2 : 30;
          },
        },
      ],
    };
  }, [data, xLabels, yLabels, isDark]);

  const options = useMemo(() => {
    const { grid: gridColor, tick: tickColor, text: labelColor } = chartInk(isDark);

    return {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 0 },
      ...click,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            title: (items: TooltipItem<'matrix'>[]) => {
              const raw = items[0]?.raw as MatrixDataPoint;
              return raw ? `${raw.y} — ${raw.x}` : '';
            },
            label: (item: TooltipItem<'matrix'>) => {
              const raw = item.raw as MatrixDataPoint | undefined;
              if (!raw) return '';
              return latestFormat.current ? latestFormat.current(raw, item.dataIndex) : `Movies: ${raw.v}`;
            },
          },
        },
      },
      scales: {
        x: {
          type: 'category' as const,
          labels: xLabels,
          offset: true,
          grid: { color: gridColor },
          ticks: { color: tickColor },
        },
        y: {
          type: 'category' as const,
          labels: yLabels,
          offset: true,
          grid: { color: gridColor },
          ticks: { color: labelColor, font: { size: 11 } },
        },
      },
    };
  }, [isDark, xLabels, yLabels, click, latestFormat]);

  return (
    <div style={{ height }}>
      <Chart
        {...a11y}
        type={'matrix' as unknown as 'bar'}
        data={chartData as unknown as ChartData<'bar'>}
        options={options as unknown as ChartOptions<'bar'>}
      />
    </div>
  );
};

export default MatrixChart;
