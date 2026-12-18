import React, { useCallback, useMemo, useRef } from 'react';
import { Scatter } from 'react-chartjs-2';
import type { Chart as ChartJS, ChartData, ChartOptions, Plugin, TooltipItem } from 'chart.js';
import { useLatest } from '../../hooks/useLatest';
import { FONT_STACK, THEME } from '../../theme/tokens';
import { formatNumber, useClickHandlers, type ClickProps } from './chartHelpers';
import { chartInk } from '../../utils/chartTheme';
import { useChartA11yProps, useReportChartTable } from './chartTitle';
import { useChartRegistry } from './chartRegistry';
import { tableFromScatter } from './chartTable';

export type AxisScale = 'linear' | 'logarithmic';

/** A shaded zone from the left edge of the plot up to x = `max`, labelled at its top-left. */
export interface ScatterBand {
  max: number;
  label: string;
}

/** A reference line y = `ratio` · x across the plot (straight on log–log axes too), labelled near its right end. */
export interface ScatterGuide {
  ratio: number;
  label: string;
}

interface GuideEnds { label: string; p0: { x: number; y: number }; p1: { x: number; y: number } }

/** Each guide's pixel ends at the x axis's minimum and maximum (y = ratio · x), with its label. */
function guideEnds(chart: ChartJS<'scatter'>, guides: readonly ScatterGuide[] | undefined): GuideEnds[] {
  const { x, y } = chart.scales;
  if (!x || !y || !guides) return [];
  return guides.map(({ ratio, label }) => ({
    label,
    p0: { x: x.getPixelForValue(x.min), y: y.getPixelForValue(ratio * x.min) },
    p1: { x: x.getPixelForValue(x.max), y: y.getPixelForValue(ratio * x.max) },
  }));
}

interface ScatterChartProps extends ClickProps {
  data: ChartData<'scatter'>;
  isDark?: boolean;
  xLabel?: string;
  yLabel?: string;
  /** Tooltip name per point, indexed by `dataIndex` of the (single) dataset. */
  pointLabels?: string[];
  /** Axis types (default linear). A log axis needs values > 0; its ticks are the powers of ten. */
  xScale?: AxisScale;
  yScale?: AxisScale;
  xBand?: ScatterBand | null;
  guides?: readonly ScatterGuide[];
  /** Formats both axes' tick labels and the tooltip values (e.g. `formatRevenue`); default plain numbers. */
  formatValue?: (n: number) => string;
}

const isPowerOfTen = (v: number) => v > 0 && Number.isInteger(Math.round(Math.log10(v) * 1e6) / 1e6);

const ScatterChart: React.FC<ScatterChartProps> = ({
  data, isDark = true, xLabel, yLabel, pointLabels, xScale = 'linear', yScale = 'linear', xBand, guides, formatValue,
  onElementClick, isClickable, clickAction,
}) => {
  const a11y = useChartA11yProps();
  // Dev-only: e2e reads exact element positions from the instance (`chart-test-registry`).
  const chartRef = useRef<ChartJS<'scatter'>>(null);
  useChartRegistry(chartRef);
  // One row per plotted film, for the card's "Show data" table and CSV; a row does what its point does.
  useReportChartTable(
    useCallback(() => tableFromScatter(data, pointLabels, xLabel, yLabel), [data, pointLabels, xLabel, yLabel]),
    { onElementClick, isClickable, clickAction }, 'point',
  );
  const click = useClickHandlers({ onElementClick, isClickable });
  // The band is drawn by an inline plugin that reads it at draw time, so the plugin object never changes.
  const latest = useLatest({ xBand, guides, isDark, formatValue });
  const hasFormat = formatValue !== undefined;

  const bandPlugin = useMemo<Plugin<'scatter'>>(() => ({
    id: 'scatterBand',
    beforeDatasetsDraw: (chart: ChartJS<'scatter'>) => {
      const { xBand: band } = latest.current;
      const ends = guideEnds(chart, latest.current.guides);
      const { x } = chart.scales;
      if (!x) return;
      const { ctx, chartArea } = chart;
      const ink = chartInk(latest.current.isDark);
      if (ends.length) {
        // Each guide from the axis minimum to its maximum, clipped to the plot; labels come after the points.
        ctx.save();
        ctx.beginPath();
        ctx.rect(chartArea.left, chartArea.top, chartArea.right - chartArea.left, chartArea.bottom - chartArea.top);
        ctx.clip();
        ctx.strokeStyle = ink.tick;
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        for (const { p0, p1 } of ends) {
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }
        ctx.restore();
      }
      if (!band) return;
      const right = Math.min(chartArea.right, Math.max(chartArea.left, x.getPixelForValue(band.max)));
      if (right <= chartArea.left) return;
      ctx.save();
      // The theme's grid ink: a faint wash that keeps the points and grid lines readable.
      ctx.fillStyle = ink.gridStrong;
      ctx.fillRect(chartArea.left, chartArea.top, right - chartArea.left, chartArea.bottom - chartArea.top);
      ctx.fillStyle = ink.tick;
      ctx.font = `11px ${FONT_STACK}`;
      ctx.textBaseline = 'top';
      ctx.fillText(band.label, chartArea.left + 6, chartArea.top + 6);
      ctx.restore();
    },
    // The guides' labels where each line leaves the plot (its right end, or its top for a steep line).
    // That's where the dots are densest, so they're drawn after the points, on a page-coloured plate.
    afterDatasetsDraw: (chart: ChartJS<'scatter'>) => {
      const ends = guideEnds(chart, latest.current.guides);
      if (!ends.length) return;
      const { ctx, chartArea } = chart;
      const isDark = latest.current.isDark;
      const plate = THEME[isDark ? 'dark' : 'light'].exportBg;
      const ink = chartInk(isDark).tick;
      ctx.save();
      // Clipped like the lines: a guide that never crosses the plot keeps its label off the axes.
      ctx.beginPath();
      ctx.rect(chartArea.left, chartArea.top, chartArea.right - chartArea.left, chartArea.bottom - chartArea.top);
      ctx.clip();
      ctx.font = `11px ${FONT_STACK}`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      for (const { label, p0, p1 } of ends) {
        const t = p1.y < chartArea.top ? (p0.y - chartArea.top) / (p0.y - p1.y) : 1;
        const lx = Math.min(chartArea.right, p0.x + (p1.x - p0.x) * t) - 4;
        const ly = Math.max(chartArea.top + 12, p0.y + (p1.y - p0.y) * t) - 2;
        const width = ctx.measureText(label).width;
        ctx.fillStyle = plate;
        ctx.fillRect(lx - width - 3, ly - 13, width + 6, 15);
        ctx.fillStyle = ink;
        ctx.fillText(label, lx, ly);
      }
      ctx.restore();
    },
  }), [latest]);

  // Log axes label only the powers of ten (Chart.js also ticks 2, 3, 5 … between them).
  const tickLabel = useCallback((type: AxisScale) => (value: string | number): string | null => {
    const v = Number(value);
    if (type === 'logarithmic' && !isPowerOfTen(v)) return null;
    const format = latest.current.formatValue;
    return format ? format(v) : v.toLocaleString('en-US');
  }, [latest]);

  const options: ChartOptions<'scatter'> = useMemo(() => {
    const { grid: gridColor, tick: tickColor } = chartInk(isDark);
    const axis = (type: AxisScale, label: string | undefined) => ({
      type,
      title: label ? { display: true, text: label, color: tickColor } : undefined,
      grid: { color: gridColor },
      ticks: { color: tickColor, ...(type === 'logarithmic' || hasFormat ? { callback: tickLabel(type) } : {}) },
    });

    return {
      responsive: true,
      maintainAspectRatio: false,
      ...click,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx: TooltipItem<'scatter'>) => {
              const name = pointLabels?.[ctx.dataIndex];
              const { x, y } = ctx.parsed;
              // Named by the chart's own axis labels, not hardcoded units (B141).
              const formatValue = latest.current.formatValue ?? formatNumber;
              // chart.js 4.6 types parsed values as number | null (a skipped point).
              const format = (v: number | null) => (v == null ? '—' : formatValue(v));
              const values = `${xLabel ?? 'x'} ${format(x)} · ${yLabel ?? 'y'} ${format(y)}`;
              return name ? `${name}: ${values}` : values;
            },
          },
        },
      },
      scales: {
        x: axis(xScale, xLabel),
        y: axis(yScale, yLabel),
      },
    };
  }, [isDark, click, xLabel, yLabel, pointLabels, xScale, yScale, hasFormat, tickLabel, latest]);

  return <Scatter ref={chartRef} {...a11y} data={data} options={options} plugins={[bandPlugin]} />;
};

export default ScatterChart;
