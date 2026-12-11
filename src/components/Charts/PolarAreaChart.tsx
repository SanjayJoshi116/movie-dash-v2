import React, { useCallback, useMemo } from 'react';
import { PolarArea } from 'react-chartjs-2';
import type { ChartData, ChartOptions } from 'chart.js';
import { useClickHandlers, type ClickProps } from './chartHelpers';
import { chartInk } from '../../utils/chartTheme';
import { useChartA11yProps, useReportChartTable } from './chartTitle';
import { tableFromChartData } from './chartTable';

interface PolarAreaChartProps extends ClickProps {
  data: ChartData<'polarArea'>;
  isDark?: boolean;
}

const PolarAreaChart: React.FC<PolarAreaChartProps> = ({ data, isDark = true, onElementClick, isClickable }) => {
  const a11y = useChartA11yProps();
  // The figures for the card's "Show data" table and CSV; a row drills down like its element.
  useReportChartTable(useCallback(() => tableFromChartData(data), [data]), { onElementClick, isClickable });
  const click = useClickHandlers({ onElementClick, isClickable });
  const options: ChartOptions<'polarArea'> = useMemo(() => {
    const { text: textColor, gridStrong: gridColor, tickMuted: tickColor } = chartInk(isDark);

    return {
      responsive: true,
      maintainAspectRatio: false,
      ...click,
      plugins: {
        legend: {
          position: 'bottom' as const,
          labels: {
            color: textColor,
            font: { family: 'Segoe UI', size: 11 },
            padding: 16,
            boxWidth: 12,
          },
        },
      },
      scales: {
        r: {
          grid: { color: gridColor },
          ticks: {
            color: tickColor,
            backdropColor: 'transparent',
            font: { size: 10 },
          },
        },
      },
    };
  }, [isDark, click]);

  return <PolarArea {...a11y} data={data} options={options} />;
};

export default PolarAreaChart;
