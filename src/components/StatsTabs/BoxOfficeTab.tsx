import React, { useMemo } from 'react';
import { Row, Col } from 'antd';
import type { ChartData } from 'chart.js';
import HorizontalBarChart from '../Charts/HorizontalBarChart';
import ScatterChart from '../Charts/ScatterChart';
import ChartBlock from './ChartBlock';
import { filmsExtra } from '../Charts/chartTable';
import { formatRevenue, drillableLabelAt } from '../../utils/statsHelpers';
import { bars } from '../../utils/chartData';
import { boxOfficeFigures, BUDGET_GUIDES, MIN_BUDGET_FOR_ROI } from '../../utils/boxOfficeFigures';
import { useDrillDown } from '../../contexts/DrilldownContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useOpenFilmAt } from './statsMovie';
import { CHART_PALETTE, CHART_PRIMARY, CHART_POSITIVE, CHART_NEGATIVE, FONT_SIZE, withAlpha } from '../../utils/chartTheme';
import type { Movie } from '../../types/movie';

interface BoxOfficeTabProps { movies: Movie[] }

const formatRoi = (n: number): string => `${n.toFixed(1)}x`;

const BoxOfficeTab: React.FC<BoxOfficeTabProps> = ({ movies }) => {
  const { isDark } = useTheme();
  const drillDown = useDrillDown();
  const openFilmAt = useOpenFilmAt();

  // Every figure comes from the pure `boxOfficeFigures` (unknown revenue/budget skipped, genre minimum).
  const figures = useMemo(() => boxOfficeFigures(movies), [movies]);

  const topGrossingData = useMemo(() => bars(figures.topGross, 'Box Office Revenue', CHART_PALETTE[1]), [figures]);
  const topBudgetData = useMemo(() => bars(figures.topBudget, 'Budget', CHART_PRIMARY), [figures]);

  // Median per genre (one blockbuster can't lift a genre); the mean and the films sit beside it.
  const avgRevenueByGenreData = useMemo(() => bars(figures.genreRevenue, 'Median Box Office Revenue', CHART_PALETTE[2]), [figures]);
  const genreExtras = useMemo(() => [
    { label: 'Mean', values: figures.genreRevenue.means, format: formatRevenue },
    filmsExtra(figures.genreRevenue.counts),
  ], [figures]);

  const flopsData = useMemo(() => bars(figures.flops, 'Loss (Revenue − Budget)', CHART_NEGATIVE), [figures]);

  const { budgetRevenueData, budgetRevenueLabels } = useMemo(() => {
    const { points } = figures.budgetRevenue;
    const data: ChartData<'scatter'> = {
      datasets: [{ label: 'Movies', data: points.map((p) => ({ x: p.x, y: p.y })), backgroundColor: withAlpha(CHART_PALETTE[5], 0.55) }],
    };
    return { budgetRevenueData: data, budgetRevenueLabels: points.map((p) => p.name) };
  }, [figures]);

  const topProfitData = useMemo(() => {
    const data = bars(figures.topProfit, 'Profit (Revenue − Budget)', CHART_POSITIVE);
    data.datasets[0].backgroundColor = figures.topProfit.values.map((p) => ((p ?? 0) >= 0 ? CHART_POSITIVE : CHART_NEGATIVE));
    return data;
  }, [figures]);

  const topRoiData = useMemo(() => bars(figures.topRoi, 'ROI (Revenue / Budget)', CHART_PALETTE[5]), [figures]);

  // Film bars open their film; genre bars drill down.

  const handleGenreClick = (index: number) => {
    const genre = drillableLabelAt(avgRevenueByGenreData.labels, index);
    if (genre) drillDown({ genres: [genre] });
  };

  return (
    <Row gutter={[24, 24]}>
      <Col xs={24} lg={12}>
        <ChartBlock title="Top 20 Highest Grossing Films" isDark={isDark} coverage={figures.topGross.coverage}>
          <HorizontalBarChart data={topGrossingData} isDark={isDark} formatValue={formatRevenue} onElementClick={openFilmAt(figures.topGross.films)} clickAction="film" />
        </ChartBlock>
      </Col>
      <Col xs={24} lg={12}>
        <ChartBlock title="Top 20 Highest Budget Films" isDark={isDark} coverage={figures.topBudget.coverage}>
          <HorizontalBarChart data={topBudgetData} isDark={isDark} formatValue={formatRevenue} onElementClick={openFilmAt(figures.topBudget.films)} clickAction="film" />
        </ChartBlock>
      </Col>
      <Col xs={24} lg={12}>
        <ChartBlock title="Top 20 Most Profitable Films (Revenue − Budget)" isDark={isDark} coverage={figures.topProfit.coverage}>
          <HorizontalBarChart data={topProfitData} isDark={isDark} formatValue={formatRevenue} onElementClick={openFilmAt(figures.topProfit.films)} clickAction="film" />
        </ChartBlock>
      </Col>
      <Col xs={24} lg={12}>
        <ChartBlock title={`Top 20 by ROI (Revenue / Budget, min $${MIN_BUDGET_FOR_ROI / 1000}K budget)`} isDark={isDark} coverage={figures.topRoi.coverage}>
          <HorizontalBarChart data={topRoiData} isDark={isDark} formatValue={formatRoi} onElementClick={openFilmAt(figures.topRoi.films)} clickAction="film" />
        </ChartBlock>
      </Col>
      <Col xs={24} lg={12}>
        <ChartBlock title="Biggest Flops (Revenue − Budget)" isDark={isDark} coverage={figures.flops.coverage}>
          {figures.flops.labels.length > 0 ? (
            <HorizontalBarChart data={flopsData} isDark={isDark} formatValue={formatRevenue} onElementClick={openFilmAt(figures.flops.films)} clickAction="film" />
          ) : (
            <p style={{ color: 'var(--text-secondary)', fontSize: FONT_SIZE.body, margin: 0 }}>No movie in scope lost money.</p>
          )}
        </ChartBlock>
      </Col>
      <Col xs={24} lg={12}>
        <ChartBlock title="Budget vs Revenue" height={480} isDark={isDark} coverage={figures.budgetRevenue.coverage}>
          <ScatterChart
            data={budgetRevenueData} isDark={isDark} xLabel="Budget" yLabel="Revenue" pointLabels={budgetRevenueLabels}
            xScale="logarithmic" yScale="logarithmic" guides={BUDGET_GUIDES} formatValue={formatRevenue}
            onElementClick={openFilmAt(figures.budgetRevenue.films)} clickAction="film"
          />
        </ChartBlock>
      </Col>
      <Col xs={24}>
        <ChartBlock title="Median Box Office Revenue by Genre (Top 15)" isDark={isDark} coverage={figures.genreRevenue.coverage}>
          <HorizontalBarChart
            data={avgRevenueByGenreData} isDark={isDark} formatValue={formatRevenue}
            extras={genreExtras} onElementClick={handleGenreClick}
          />
        </ChartBlock>
      </Col>
    </Row>
  );
};

export default BoxOfficeTab;
