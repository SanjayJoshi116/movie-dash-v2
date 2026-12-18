import React, { useCallback, useMemo, useRef } from 'react';
import { Chart } from 'react-chartjs-2';
import { Chart as ChartJS } from 'chart.js';
import type { TooltipItem, ChartData, ChartOptions, Plugin } from 'chart.js';
import { MatrixController, MatrixElement } from 'chartjs-chart-matrix';
import { CHART_PRIMARY, withAlpha, chartInk, rampColor, rampPosition, inkOn } from '../../utils/chartTheme';
import { FONT_STACK } from '../../theme/tokens';
import { shownRange } from '../../utils/heatmap';
import { useChartA11yProps, useReportChartTable } from './chartTitle';
import { useChartRegistry } from './chartRegistry';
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
  /** The short value written inside a cell big enough for it (default the number); read at draw time. */
  cellText?: (point: MatrixDataPoint) => string;
  xLabels: string[];
  yLabels: string[];
  height?: number;
  isDark?: boolean;
}

const MatrixChart: React.FC<MatrixChartProps> = ({
  data, xLabels, yLabels, height = 400, isDark = true, onElementClick, isClickable, clickAction, formatValue, cellText,
}) => {
  const a11y = useChartA11yProps();
  // Dev-only: e2e reads exact cell positions from the instance (`chart-test-registry`).
  const chartRef = useRef<ChartJS<'bar'>>(null);
  useChartRegistry(chartRef);
  // The click index is the flat data index (Chart.js's element index in the one dataset).
  const click = useClickHandlers({ onElementClick, isClickable });
  const latestFormat = useLatest(formatValue);
  // The grid as a table for the card's "Show data" and CSV; cells aren't drill-downs there (a cell
  // is a row × column pair), so rows get no click, but the card still shows the click hint.
  useReportChartTable(useCallback(() => {
    const indexOf = new Map(data.map((p, i) => [p, i]));
    return tableFromMatrix(data, xLabels, yLabels, (p) => {
      const format = latestFormat.current;
      return format ? format(p, indexOf.get(p) ?? -1) : formatNumber(p.v);
    });
  }, [data, xLabels, yLabels, latestFormat]), { onElementClick, isClickable, clickAction }, 'cell', false);
  // Colours from the one sequential ramp (`chart-readability`): the lowest non-zero value shown gets the
  // first step, the highest the last; a 0 cell has no fill (only the hairline border), so "none" never
  // looks like "few".
  const range = useMemo(() => shownRange(data.map((d) => d.v)), [data]);
  const fillOf = useCallback(
    (v: number) => (range && v > 0 ? rampColor(rampPosition(v, range.min, range.max), isDark) : 'transparent'),
    [range, isDark],
  );
  const chartData = useMemo(() => {
    const borderColor = isDark ? 'rgba(255,255,255,0.08)' : withAlpha(CHART_PRIMARY, 0.25);

    return {
      datasets: [
        {
          label: 'Movies',
          data,
          backgroundColor: (ctx: ScriptableCtx) => fillOf(ctx.raw?.v ?? 0),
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
  }, [data, xLabels, yLabels, isDark, fillOf]);

  // Each non-empty cell's value written inside it, when the cell is at least 36 × 20 px (skipped on
  // phones), in white or black, whichever reads better on that step (`inkOn`). react-chartjs-2 reads
  // `plugins` only when it creates the chart, so the plugin is stable and reads the latest values.
  const drawState = useLatest({ data, fillOf, cellText, columns: xLabels.length, rows: yLabels.length });
  const valuesPlugin = useMemo<Plugin<'bar'>>(() => ({
    id: 'matrixCellValues',
    afterDatasetsDraw: (chart) => {
      const { data: points, fillOf: fill, cellText: text, columns, rows } = drawState.current;
      const area = chart.chartArea;
      if (!area || area.width / columns - 2 < 36 || area.height / rows - 2 < 20) return;
      const { ctx } = chart;
      ctx.save();
      ctx.font = `11px ${FONT_STACK}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      chart.getDatasetMeta(0).data.forEach((element, i) => {
        const point = points[i];
        if (!point || point.v <= 0) return;
        const { x, y } = element.tooltipPosition(false); // the cell centre (matrix: getCenterPoint, untyped)
        if (x == null || y == null) return; // chart.js 4.6 types: a point not yet laid out has null coordinates
        ctx.fillStyle = inkOn(fill(point.v));
        ctx.fillText(text?.(point) ?? formatNumber(point.v), x, y);
      });
      ctx.restore();
    },
  }), [drawState]);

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
        ref={chartRef}
        {...a11y}
        type={'matrix' as unknown as 'bar'}
        plugins={[valuesPlugin]}
        data={chartData as unknown as ChartData<'bar'>}
        options={options as unknown as ChartOptions<'bar'>}
      />
    </div>
  );
};

export default MatrixChart;
