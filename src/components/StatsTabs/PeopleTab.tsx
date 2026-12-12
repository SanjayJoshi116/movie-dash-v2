import React, { useMemo } from 'react';
import { Row, Col } from 'antd';
import HorizontalBarChart from '../Charts/HorizontalBarChart';
import DoughnutChart from '../Charts/DoughnutChart';
import ChartBlock from './ChartBlock';
import { filmsExtra } from '../Charts/chartTable';
import { drillableLabelAt } from '../../utils/statsHelpers';
import { bars, makeDoughnut } from '../../utils/chartData';
import { peopleFigures, MIN_FILMS } from '../../utils/peopleFigures';
import { useDrillDown } from '../../contexts/DrilldownContext';
import { useTheme } from '../../contexts/ThemeContext';
import { CHART_PALETTE, CHART_PRIMARY } from '../../utils/chartTheme';
import type { Movie } from '../../types/movie';

interface PeopleTabProps { movies: Movie[] }

const PeopleTab: React.FC<PeopleTabProps> = ({ movies }) => {
  const { isDark } = useTheme();
  const drillDown = useDrillDown();

  // Every figure comes from the pure `peopleFigures` (unknowns, the vote rule and the 2-film minimum).
  const figures = useMemo(() => peopleFigures(movies), [movies]);
  const topActorsData = useMemo(() => bars(figures.topActors, 'Appearances', CHART_PRIMARY), [figures]);
  const topDirectorsData = useMemo(() => bars(figures.topDirectors, 'Movies', CHART_PALETTE[1]), [figures]);
  const ratedDirectorsData = useMemo(() => bars(figures.ratedDirectors, 'Avg Vote', CHART_PALETTE[6]), [figures]);
  const ratedActorsData = useMemo(() => bars(figures.ratedActors, 'Avg Vote', CHART_PALETTE[5]), [figures]);
  const pairsData = useMemo(() => bars(figures.pairs, 'Films together', CHART_PALETTE[3]), [figures]);
  const companyDoughnutData = useMemo(() => makeDoughnut(figures.companies, 'Movies by Company', isDark), [figures, isDark]);

  // Plain functions: the chart wrappers read callbacks at event time (useLatest), so identity doesn't matter.
  const handleDirectorClick = (index: number) => {
    const name = drillableLabelAt(topDirectorsData.labels, index);
    if (name) drillDown({ directors: [name] });
  };
  const isDirectorClickable = (index: number) => drillableLabelAt(topDirectorsData.labels, index) !== null;

  const handleActorClick = (index: number) => {
    const name = drillableLabelAt(topActorsData.labels, index);
    if (name) drillDown({ actors: [name] });
  };
  const handleRatedActorClick = (index: number) => {
    const name = drillableLabelAt(ratedActorsData.labels, index);
    if (name) drillDown({ actors: [name] });
  };
  // "Other" is many companies: not a drill-down target.
  const handleCompanyClick = (index: number) => {
    const name = drillableLabelAt(companyDoughnutData.labels, index);
    if (name) drillDown({ companies: [name] });
  };
  const isCompanyClickable = (index: number) => drillableLabelAt(companyDoughnutData.labels, index) !== null;

  // A pair opens the films both made together: director and actor filters at once.
  const handlePairClick = (index: number) => {
    const director = figures.pairs.directors[index];
    const actor = figures.pairs.actors[index];
    if (director && actor) drillDown({ directors: [director], actors: [actor] });
  };

  const handleAvgVoteDirectorClick = (index: number) => {
    const name = drillableLabelAt(ratedDirectorsData.labels, index);
    if (name) drillDown({ directors: [name] });
  };

  return (
    <Row gutter={[24, 24]}>
      <Col xs={24} lg={12}>
        <ChartBlock title="Top 15 Actors & Actresses" isDark={isDark}><HorizontalBarChart data={topActorsData} isDark={isDark} onElementClick={handleActorClick} /></ChartBlock>
      </Col>
      <Col xs={24} lg={12}>
        <ChartBlock title="Top 15 Directors" isDark={isDark}><HorizontalBarChart data={topDirectorsData} isDark={isDark} onElementClick={handleDirectorClick} isClickable={isDirectorClickable} /></ChartBlock>
      </Col>
      <Col xs={24} lg={12}>
        <ChartBlock title={`Highest Rated Directors (${MIN_FILMS}+ films)`} isDark={isDark} coverage={figures.ratedDirectors.coverage}>
          <HorizontalBarChart data={ratedDirectorsData} isDark={isDark} extras={[filmsExtra(figures.ratedDirectors.counts)]} onElementClick={handleAvgVoteDirectorClick} />
        </ChartBlock>
      </Col>
      <Col xs={24} lg={12}>
        <ChartBlock title={`Highest Rated Actors & Actresses (${MIN_FILMS}+ films)`} isDark={isDark} coverage={figures.ratedActors.coverage}>
          <HorizontalBarChart data={ratedActorsData} isDark={isDark} extras={[filmsExtra(figures.ratedActors.counts)]} onElementClick={handleRatedActorClick} />
        </ChartBlock>
      </Col>
      <Col xs={24} lg={12}>
        <ChartBlock title="Movies by Production Company" height={440} isDark={isDark}><DoughnutChart data={companyDoughnutData} isDark={isDark} onElementClick={handleCompanyClick} isClickable={isCompanyClickable} /></ChartBlock>
      </Col>
      <Col xs={24} lg={12}>
        <ChartBlock title="Frequent Director × Actor Pairs" isDark={isDark}>
          <HorizontalBarChart data={pairsData} isDark={isDark} onElementClick={handlePairClick} />
        </ChartBlock>
      </Col>
    </Row>
  );
};

export default PeopleTab;
