import React, { useMemo } from 'react';
import { Row, Col } from 'antd';
import BarChart from '../Charts/BarChart';
import HorizontalBarChart from '../Charts/HorizontalBarChart';
import ChartBlock from './ChartBlock';
import { bucketsExtra, filmsExtra } from '../Charts/chartTable';
import { bars } from '../../utils/chartData';
import { runtimeFigures } from '../../utils/runtimeFigures';
import { RUNTIME_BUCKETS, bucketToRange } from '../../utils/chartBuckets';
import { computeFilterSpans } from '../../utils/filterSpans';
import { useDrillDown } from '../../contexts/DrilldownContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useOpenFilmAt } from './statsMovie';
import { CHART_PALETTE, CHART_PRIMARY } from '../../utils/chartTheme';
import type { Movie } from '../../types/movie';

/** The runtime bucket charts' "Includes" line and column (each bucket's real bounds). */
const RUNTIME_INCLUDES = bucketsExtra(RUNTIME_BUCKETS, 'runtime');

interface RuntimeTabProps { movies: Movie[] }

const RuntimeTab: React.FC<RuntimeTabProps> = ({ movies }) => {
  const { isDark } = useTheme();
  const drillDown = useDrillDown();
  const openFilmAt = useOpenFilmAt();

  // Every figure comes from the pure `runtimeFigures` (unknown runtimes and unrated films skipped).
  const figures = useMemo(() => runtimeFigures(movies), [movies]);

  const top50RuntimeData = useMemo(() => bars(figures.longest, 'Runtime (mins)', CHART_PALETTE[2]), [figures]);
  // A bucket with no rated movie has no average: null (no bar), not a fake 0.
  const runtimeBucketVoteData = useMemo(() => bars(figures.voteByRuntime, 'Avg Vote', CHART_PALETTE[3]), [figures]);
  const avgRuntimeByDecadeData = useMemo(() => bars(figures.runtimeByDecade, 'Avg Runtime (mins)', CHART_PALETTE[4]), [figures]);
  // How long the films are: the same buckets as the vote-by-length chart and the drill-down.
  const distributionData = useMemo(() => bars(figures.distribution, 'Movies', CHART_PRIMARY), [figures]);

  // The open "> 180 min" bucket ends at the Movies runtime slider's own max.
  const maxRuntime = useMemo(() => computeFilterSpans(movies).runtimeMax, [movies]);

  // Plain functions: the chart wrappers read callbacks at event time (useLatest), so identity doesn't matter.
  const handleRuntimeBucketClick = (index: number) => {
    const bucket = RUNTIME_BUCKETS[index];
    if (bucket) drillDown({ runtimeRange: bucketToRange(bucket, 1, maxRuntime) });
  };
  // An empty bucket lists nothing: not a drill-down target.
  const isDistributionClickable = (index: number) => (figures.distribution.values[index] ?? 0) > 0;

  const handleDecadeClick = (index: number) => {
    const start = parseInt(avgRuntimeByDecadeData.labels?.[index] as string, 10);
    if (!isNaN(start)) drillDown({ yearRange: [start, start + 9] });
  };

  return (
    <Row gutter={[24, 24]}>
      <Col xs={24} lg={12}>
        <ChartBlock title="Runtime Distribution" height={320} isDark={isDark} coverage={figures.distribution.coverage}>
          <BarChart data={distributionData} isDark={isDark} countAxis extras={[RUNTIME_INCLUDES]} onElementClick={handleRuntimeBucketClick} isClickable={isDistributionClickable} />
        </ChartBlock>
      </Col>
      <Col xs={24} lg={12}>
        <ChartBlock title="Avg Vote by Runtime Length" isDark={isDark} coverage={figures.voteByRuntime.coverage}>
          <HorizontalBarChart data={runtimeBucketVoteData} isDark={isDark} extras={[RUNTIME_INCLUDES, filmsExtra(figures.voteByRuntime.counts)]} onElementClick={handleRuntimeBucketClick} />
        </ChartBlock>
      </Col>
      <Col xs={24}>
        <ChartBlock title="Avg Runtime by Decade" height={320} isDark={isDark} coverage={figures.runtimeByDecade.coverage}>
          <BarChart data={avgRuntimeByDecadeData} isDark={isDark} extras={[filmsExtra(figures.runtimeByDecade.counts)]} onElementClick={handleDecadeClick} />
        </ChartBlock>
      </Col>
      <Col xs={24}>
        <ChartBlock title="Top 50 Longest Films" isDark={isDark} coverage={figures.longest.coverage}><HorizontalBarChart data={top50RuntimeData} isDark={isDark} onElementClick={openFilmAt(figures.longest.films)} clickAction="film" /></ChartBlock>
      </Col>
    </Row>
  );
};

export default RuntimeTab;
