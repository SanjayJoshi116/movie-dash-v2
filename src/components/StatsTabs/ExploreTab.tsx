import React, { useMemo, useState } from 'react';
import { Row, Col, Segmented } from 'antd';
import type { ChartData } from 'chart.js';
import HorizontalBarChart from '../Charts/HorizontalBarChart';
import MatrixChart from '../Charts/MatrixChart';
import type { MatrixDataPoint } from '../Charts/MatrixChart';
import TopNExplorer from '../TopNExplorer';
import ChartBlock from './ChartBlock';
import { CHART_PRIMARY, SEQUENTIAL_RAMP, FONT_SIZE } from '../../utils/chartTheme';
import { groupByField, topN } from '../../utils/statsHelpers';
import { useTheme } from '../../contexts/ThemeContext';
import { useDrillDown } from '../../contexts/DrilldownContext';
import type { Movie } from '../../types/movie';
import { cellShortText, cellValue, decadeGenreMatrix, formatCell, keyLabel, shownRange, type HeatmapMode } from '../../utils/heatmap';

interface ExploreTabProps { movies: Movie[] }

const TOP_GENRES_N = 10;

/**
 * The heatmap's colour key (`chart-readability`): the ramp from the lowest to the highest value shown,
 * labelled in the mode's unit, plus the empty-cell swatch. Hidden from assistive tech: the data table
 * carries the values; the key is for reading colours.
 */
const HeatmapKey: React.FC<{ mode: HeatmapMode; values: readonly number[]; isDark: boolean }> = ({ mode, values, isDark }) => {
  const range = shownRange(values);
  if (!range) return null;
  const steps = SEQUENTIAL_RAMP[isDark ? 'dark' : 'light'];
  const text = { color: 'var(--text-secondary)', fontSize: FONT_SIZE.label };
  return (
    <div className="heatmap-key" aria-hidden="true" style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
      <span style={text}>{keyLabel(mode, range.min)}</span>
      <span style={{ width: 140, height: 10, borderRadius: 2, background: `linear-gradient(to right, ${steps.join(', ')})` }} />
      <span style={text}>{keyLabel(mode, range.max)}</span>
      <span style={{ ...text, display: 'inline-flex', alignItems: 'center', gap: 4, marginInlineStart: 12 }}>
        <span style={{ width: 12, height: 12, border: '1px solid var(--text-muted)', borderRadius: 2 }} />
        Empty: no movies
      </span>
    </div>
  );
};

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

  // Decade × Genre (`stats-explore-tab`): counts, or shares so busy decades don't drown out the rest.
  const [heatMode, setHeatMode] = useState<HeatmapMode>('count');
  const matrix = useMemo(
    () => decadeGenreMatrix(movies, topN(genreCounts, TOP_GENRES_N).map(([g]) => g)),
    [movies, genreCounts],
  );
  const decadeLabels = useMemo(() => matrix.decades.map((d) => `${d}s`), [matrix]);
  const matrixData = useMemo<MatrixDataPoint[]>(
    () => matrix.decades.flatMap((_, d) => matrix.genres.map((genre, g) => ({
      x: decadeLabels[d], y: genre, v: cellValue(heatMode, matrix, d, g),
    }))),
    [matrix, decadeLabels, heatMode],
  );
  // Data index → the cell's decade and genre (points are decade-major, one per top genre).
  const cellAt = (index: number) => {
    const d = Math.floor(index / matrix.genres.length);
    const g = index % matrix.genres.length;
    return { decade: matrix.decades[d], genre: matrix.genres[g], count: matrix.counts[d][g] };
  };
  // A cell with movies opens them: genre + decade, which the Stats scope intersects.
  const handleCellClick = (index: number) => {
    const { decade, genre } = cellAt(index);
    drillDown({ genres: [genre], yearRange: [decade, decade + 9] });
  };

  const handleGenreClick = (index: number) => {
    const genre = genreBarData.labels?.[index] as string | undefined;
    if (genre) drillDown({ genres: [genre] });
  };

  return (
    <Row gutter={[24, 24]}>
      <Col xs={24} lg={12}>
        <ChartBlock title="Genre Distribution (Top 20)" isDark={isDark}>
          <HorizontalBarChart data={genreBarData} isDark={isDark} countAxis onElementClick={handleGenreClick} />
        </ChartBlock>
      </Col>
      <Col xs={24} lg={12}>
        <ChartBlock title="Decade × Genre" isDark={isDark}>
          <Segmented<HeatmapMode>
            aria-label="Heatmap values"
            size="small"
            value={heatMode}
            onChange={setHeatMode}
            options={[
              { label: 'Count', value: 'count' },
              { label: '% of decade', value: 'decade' },
              { label: '% of genre', value: 'genre' },
            ]}
            style={{ marginBottom: 8 }}
          />
          <MatrixChart
            data={matrixData}
            xLabels={decadeLabels}
            yLabels={matrix.genres}
            height={388}
            isDark={isDark}
            onElementClick={handleCellClick}
            isClickable={(i) => cellAt(i).count > 0}
            cellText={(p) => cellShortText(heatMode, p.v)}
            formatValue={(p, i) => {
              const { decade, genre, count } = cellAt(i);
              const text = formatCell(heatMode, p.v, decade, genre);
              return heatMode === 'count' ? text : `${text} (${formatCell('count', count, decade, genre)})`;
            }}
          />
          <HeatmapKey mode={heatMode} values={matrixData.map((p) => p.v)} isDark={isDark} />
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
