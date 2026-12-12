import React, { useMemo } from 'react';
import { Row, Col } from 'antd';
import type { ChartData } from 'chart.js';
import BarChart from '../Charts/BarChart';
import HorizontalBarChart from '../Charts/HorizontalBarChart';
import LineChart from '../Charts/LineChart';
import ScatterChart from '../Charts/ScatterChart';
import ChartBlock from './ChartBlock';
import { bucketsExtra, filmsExtra } from '../Charts/chartTable';
import { drillableLabelAt, VOTE_STEP, VOTE_MAX } from '../../utils/statsHelpers';
import { bars } from '../../utils/chartData';
import { VOTE_BUCKETS, bucketToRange } from '../../utils/chartBuckets';
import { ratingsFigures } from '../../utils/ratingsFigures';
import { useDrillDown } from '../../contexts/DrilldownContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useOpenFilmAt } from './statsMovie';
import { CHART_PALETTE, CHART_PRIMARY, withAlpha } from '../../utils/chartTheme';
import type { Movie } from '../../types/movie';

/** Vote Average Distribution's "Includes" line and column (each bucket's real bounds). */
const VOTE_EXTRAS = [bucketsExtra(VOTE_BUCKETS, 'vote')];

interface RatingsTabProps { movies: Movie[] }

const RatingsTab: React.FC<RatingsTabProps> = ({ movies }) => {
  const { isDark } = useTheme();
  const drillDown = useDrillDown();
  const openFilmAt = useOpenFilmAt();

  // Every figure comes from the pure `ratingsFigures` (unrated films skipped, category minimums).
  const figures = useMemo(() => ratingsFigures(movies), [movies]);

  const voteDistData = useMemo(() => bars(figures.voteDistribution, 'Movies', CHART_PRIMARY), [figures]);
  const avgVoteByGenreData = useMemo(() => bars(figures.genreAverages, 'Avg Vote', CHART_PALETTE[6]), [figures]);
  // Ranked by average, highest first; labels are language names, the click uses the code behind each.
  const avgVoteByLanguageData = useMemo(() => bars(figures.languageAverages, 'Avg Vote', CHART_PRIMARY), [figures]);

  // Years with no rated release are `null`, so the line breaks there (spanGaps stays false) and they
  // aren't drill-down targets.
  const avgVoteByYearData = useMemo<ChartData<'line', (number | null)[]>>(() => ({
    labels: figures.yearAverages.labels,
    datasets: [{
      label: 'Avg Vote',
      data: figures.yearAverages.values,
      borderColor: CHART_PALETTE[1],
      backgroundColor: withAlpha(CHART_PALETTE[1], 0.15),
      fill: true,
    }],
  }), [figures]);

  const { voteScatterData, voteScatterLabels } = useMemo(() => {
    const { points } = figures.scatter;
    const data: ChartData<'scatter'> = {
      datasets: [{
        label: 'Movies',
        data: points.map(p => ({ x: p.x, y: p.y })),
        backgroundColor: withAlpha(CHART_PRIMARY, 0.5),
      }],
    };
    return { voteScatterData: data, voteScatterLabels: points.map(p => p.name) };
  }, [figures]);

  // Plain functions: the chart wrappers read callbacks at event time (useLatest), so identity doesn't matter.
  // onElementClick only fires for elements isClickable accepts, so handleYearClick needs no second guard.
  const handleVoteBucketClick = (index: number) => {
    const bucket = VOTE_BUCKETS[index];
    if (bucket) drillDown({ voteRange: bucketToRange(bucket, VOTE_STEP, VOTE_MAX) });
  };

  const handleGenreClick = (index: number) => {
    const genre = drillableLabelAt(avgVoteByGenreData.labels, index);
    if (genre) drillDown({ genres: [genre] });
  };

  const voteBand = useMemo(() => {
    const floor = figures.scatter.voteFloor;
    return floor === null ? null : { max: floor, label: `Fewer than ${floor} votes` };
  }, [figures]);

  const handleLanguageClick = (index: number) => {
    const code = figures.languageAverages.codes[index];
    if (code) drillDown({ languages: [code] });
  };

  const isYearClickable = (index: number) => typeof avgVoteByYearData.datasets[0].data[index] === 'number';
  const handleYearClick = (index: number) => {
    const year = parseInt(avgVoteByYearData.labels?.[index] as string, 10);
    drillDown({ yearRange: [year, year] });
  };

  return (
    <Row gutter={[24, 24]}>
      <Col xs={24} lg={12}>
        <ChartBlock title="Vote Average Distribution" height={360} isDark={isDark} coverage={figures.voteDistribution.coverage}>
          <BarChart data={voteDistData} isDark={isDark} countAxis extras={VOTE_EXTRAS} onElementClick={handleVoteBucketClick} />
        </ChartBlock>
      </Col>
      <Col xs={24} lg={12}>
        <ChartBlock title="Average Vote by Language" isDark={isDark} coverage={figures.languageAverages.coverage}>
          <HorizontalBarChart
            data={avgVoteByLanguageData} isDark={isDark}
            extras={[filmsExtra(figures.languageAverages.counts)]} onElementClick={handleLanguageClick}
          />
        </ChartBlock>
      </Col>
      <Col xs={24}>
        <ChartBlock title="Average Vote by Year" height={360} isDark={isDark} coverage={figures.yearAverages.coverage}>
          <LineChart data={avgVoteByYearData} isDark={isDark} extras={[filmsExtra(figures.yearAverages.counts)]} onElementClick={handleYearClick} isClickable={isYearClickable} />
        </ChartBlock>
      </Col>
      <Col xs={24}>
        <ChartBlock title="Average Vote by Genre (Top 15)" isDark={isDark} coverage={figures.genreAverages.coverage}>
          <HorizontalBarChart data={avgVoteByGenreData} isDark={isDark} extras={[filmsExtra(figures.genreAverages.counts)]} onElementClick={handleGenreClick} />
        </ChartBlock>
      </Col>
      <Col xs={24}>
        <ChartBlock title="Vote Count vs Vote Average (outlier check)" height={400} isDark={isDark} coverage={figures.scatter.coverage}>
          <ScatterChart
            data={voteScatterData} isDark={isDark} xLabel="Vote Count" yLabel="Vote Average" pointLabels={voteScatterLabels}
            xScale="logarithmic" xBand={voteBand} onElementClick={openFilmAt(figures.scatter.films)} clickAction="film"
          />
        </ChartBlock>
      </Col>
    </Row>
  );
};

export default RatingsTab;
