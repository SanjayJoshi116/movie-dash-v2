import React, { useCallback, useMemo, useRef } from 'react';
import { Grid } from 'antd';
import { Doughnut } from 'react-chartjs-2';
import type { Chart as ChartJS, ChartData, ChartOptions } from 'chart.js';
import { shareLabel, shares, useClickHandlers, type ClickProps } from './chartHelpers';
import { chartInk } from '../../utils/chartTheme';
import { useChartA11yProps, useReportChartTable } from './chartTitle';
import { useChartRegistry } from './chartRegistry';
import { tableFromChartData } from './chartTable';

// Chart.js caps a bottom legend at half the chart height and drops rows past that, so on phones
// (where the legend wraps to many rows) every doughnut uses the compact sizing.
const LEGEND_SIZES = {
  compact: { size: 11, padding: 8, boxWidth: 10 },
  normal: { size: 12, padding: 20, boxWidth: 40 },
} as const;

interface DoughnutChartProps extends ClickProps {
  data: ChartData<'doughnut'>;
  isDark?: boolean;
}

const DoughnutChart: React.FC<DoughnutChartProps> = ({ data, isDark = true, onElementClick, isClickable, clickAction }) => {
  const a11y = useChartA11yProps();
  // Dev-only: e2e reads exact element positions from the instance (`chart-test-registry`).
  const chartRef = useRef<ChartJS<'doughnut'>>(null);
  useChartRegistry(chartRef);
  // The figures for the card's "Show data" table and CSV, with each segment's share of the total
  // ("Other" included); a row drills down like its element.
  useReportChartTable(useCallback(() => tableFromChartData(data, undefined, [
    { label: 'Share', values: shares(data.datasets[0]?.data ?? []), format: (n) => `${n}%` },
  ]), [data]), { onElementClick, isClickable, clickAction }, 'segment');
  // Strictly false (defensive): an unknown breakpoint must not count as "narrow".
  const compact = Grid.useBreakpoint().md === false;
  const click = useClickHandlers({ onElementClick, isClickable });

  const options: ChartOptions<'doughnut'> = useMemo(() => {
    const { text: textColor } = chartInk(isDark);
    const { size, padding, boxWidth } = LEGEND_SIZES[compact ? 'compact' : 'normal'];

    return {
      responsive: true,
      maintainAspectRatio: false,
      ...click,
      plugins: {
        // "Drama: 412 (21%)": the value and its share of the chart's total (`chart-readability`).
        tooltip: {
          callbacks: {
            label: (ctx) => shareLabel(ctx.label, ctx.raw, shares(ctx.dataset.data)[ctx.dataIndex] ?? null),
          },
        },
        legend: {
          position: 'bottom' as const,
          labels: {
            color: textColor,
            font: { size },
            padding,
            boxWidth,
          },
        },
      },
    };
  }, [isDark, click, compact]);

  return <Doughnut ref={chartRef} {...a11y} data={data} options={options} />;
};

export default DoughnutChart;
