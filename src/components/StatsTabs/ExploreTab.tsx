import React, { useMemo } from 'react';
import { Row, Col } from 'antd';
import type { ChartData } from 'chart.js';
import HorizontalBarChart from '../Charts/HorizontalBarChart';
import MatrixChart from '../Charts/MatrixChart';
import type { MatrixDataPoint } from '../Charts/MatrixChart';
import TopNExplorer from '../TopNExplorer';
import ChartBlock from './ChartBlock';
import { CHART_PRIMARY } from '../../utils/chartTheme';
import { groupByField, splitNames, topN } from '../../utils/statsHelpers';
import { useTheme } from '../../contexts/ThemeContext';
import { useDrillDown } from '../../contexts/DrilldownContext';
import type { Movie } from '../../types/movie';
import { movieNumbers } from '../../utils/movieNumbers';

interface ExploreTabProps { movies: Movie[] }

const TOP_GENRES_N = 10;

const ExploreTab: React.FC<ExploreTabProps> = ({ movies }) => {
  const { isDark } = useTheme();
  const drillDown = useDrillDown();

  const genreCounts = useMemo(() => groupByField(movies, 'Genres'), [movies]);

  const genreBarData = useMemo<ChartData<'bar'>>(() => {
    const top = topN(genreCounts, 20);
    return {
      labels: top.map(([label]) => label),
      datasets: [{ label: 'Movies', data: top.map(([, v]) => v), backgroundColor: CHART_PRIMARY }],
    };
  }, [genreCounts]);

  const { matrixData, matrixGenres, decadeLabels } = useMemo(() => {
    const decadeSet = new Set<string>();
    movies.forEach(m => {
      const year = movieNumbers(m).year;
      if (year !== null) decadeSet.add(`${Math.floor(year / 10) * 10}s`);
    });
    const topGenres = topN(genreCounts, TOP_GENRES_N).map(([g]) => g);

    const decades = [...decadeSet].sort();

    const matrix: Record<string, Record<string, number>> = {};
    decades.forEach(d => {
      matrix[d] = {};
      topGenres.forEach(g => { matrix[d][g] = 0; });
    });

    movies.forEach(m => {
      const year = movieNumbers(m).year;
      if (year === null) return;
      const decadeLabel = `${Math.floor(year / 10) * 10}s`;
      if (!matrix[decadeLabel]) return;
      splitNames(m.Genres).forEach(genre => {
        if (topGenres.includes(genre)) {
          matrix[decadeLabel][genre] = (matrix[decadeLabel][genre] ?? 0) + 1;
        }
      });
    });

    const matrixData: MatrixDataPoint[] = [];
    decades.forEach(decade => {
      topGenres.forEach(genre => {
        matrixData.push({ x: decade, y: genre, v: matrix[decade]?.[genre] ?? 0 });
      });
    });

    return { matrixData, matrixGenres: topGenres, decadeLabels: decades };
  }, [movies, genreCounts]);

  const handleGenreClick = (index: number) => {
    const genre = genreBarData.labels?.[index] as string | undefined;
    if (genre) drillDown({ genres: [genre] });
  };

  return (
    <Row gutter={[24, 24]}>
      <Col xs={24} lg={12}>
        <ChartBlock title="Genre Distribution (Top 20)" height={420} isDark={isDark}>
          <HorizontalBarChart data={genreBarData} height={420} isDark={isDark} onElementClick={handleGenreClick} />
        </ChartBlock>
      </Col>
      <Col xs={24} lg={12}>
        <ChartBlock title="Year × Genre Heatmap" height={420} isDark={isDark}>
          <MatrixChart data={matrixData} xLabels={decadeLabels} yLabels={matrixGenres} height={420} isDark={isDark} />
        </ChartBlock>
      </Col>
      <Col xs={24}>
        <ChartBlock title="Top 10 Explorer" isDark={isDark}>
          <TopNExplorer movies={movies} isDark={isDark} />
        </ChartBlock>
      </Col>
    </Row>
  );
};

export default ExploreTab;
