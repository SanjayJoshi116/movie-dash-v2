import React, { useMemo, useState } from 'react';
import { Row, Col, Typography, Button, Tag, Grid, Empty } from 'antd';
import { useNavigate } from 'react-router';
import type { ChartData } from 'chart.js';
import {
  UnorderedListOutlined,
  BarChartOutlined,
  TrophyOutlined,
  LikeOutlined,
  PlusCircleOutlined,
  ThunderboltOutlined,
  CalendarOutlined,
  ClockCircleOutlined,
  VideoCameraOutlined,
  StarOutlined,
  DollarOutlined,
} from '@ant-design/icons';
import { useMovies } from '../hooks/useMovies';
import { useTheme } from '../contexts/ThemeContext';
import StatCard from '../components/StatCard';
import DashboardSection from '../components/DashboardSection';
import LoadingError from '../components/LoadingError';
import LineChart from '../components/Charts/LineChart';
import BarChart from '../components/Charts/BarChart';
import DoughnutChart from '../components/Charts/DoughnutChart';
import { ChartTableContext, ChartTitleContext, useChartDataPanel } from '../components/Charts/chartTitle';
import { ChartDataTable, ChartDataToggle, ChartHint } from '../components/Charts/ChartDataTable';
import PosterThumb from '../components/PosterThumb';
import { useLazyMovieDrawer } from '../hooks/useLazyMovieDrawer';
import EmptyState from '../components/EmptyState';
import { getCardStyle, SPACING, FONT_SIZE, CHART_PALETTE, CHART_PRIMARY, withAlpha } from '../utils/chartTheme';
import { movieNumbers } from '../utils/movieNumbers';
import { formatRevenue, drillableLabelAt, parseVote, VOTE_STEP, VOTE_MAX, MAX_NAMED_CATEGORIES } from '../utils/statsHelpers';
import { makeDoughnut } from '../utils/chartData';
import { RATING_BUCKETS, bucketToRange } from '../utils/chartBuckets';
import { bucketsExtra } from '../components/Charts/chartTable';
import { computeDashboard, formatVoteCount, lastAdded, addedDate, pickToWatch } from '../utils/dashboardData';
import type { TabKey } from './Stats';
import { useDrillDown } from '../contexts/DrilldownContext';
import { formatDateDDMMYYYY } from '../utils/formatDate';
import type { Movie } from '../types/movie';
import PageTitle from '../components/PageTitle';
import { rowKey } from '../utils/rowKeys';

/** The vote badge text, or null when the movie is unrated (parseVote's rule). */
const formatVoteBadge = (raw: string): string | null => (parseVote(raw) === null ? null : `⭐ ${raw}`);

const NOT_RATED = 'Not rated';
/** The rating chart's "Includes" tooltip line and table column (each bucket's real bounds). */
const RATING_EXTRAS = [bucketsExtra(RATING_BUCKETS, 'vote')];

const { Title, Text } = Typography;

interface HighlightCardProps {
  icon: React.ReactNode;
  label: string;
  movie: Movie | null;
  detail: string;
  onSelect: (movie: Movie) => void;
}

const HighlightCard: React.FC<HighlightCardProps> = ({ icon, label, movie, detail, onSelect }) => (
  <div
    style={{ ...getCardStyle(), padding: SPACING.xl, height: '100%', cursor: movie ? 'pointer' : undefined }}
    // Named by its content (label, name, detail): an aria-label could drift from the visible text
    // (axe label-content-name-mismatch, B229).
    role={movie ? 'button' : undefined}
    tabIndex={movie ? 0 : undefined}
    onClick={movie ? () => onSelect(movie) : undefined}
    onKeyDown={movie ? (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(movie); }
    } : undefined}
  >
    <div style={{ display: 'flex', alignItems: 'center', gap: SPACING.sm, marginBottom: SPACING.md, color: 'var(--text-secondary)', fontSize: FONT_SIZE.label }}>
      <span aria-hidden="true">{icon}</span>
      {label}
    </div>
    {movie ? (
      <div style={{ display: 'flex', alignItems: 'center', gap: SPACING.md }}>
        <PosterThumb movie={movie} width={48} height={72} decorative />
        <div style={{ minWidth: 0 }}>
          <div style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: 17, marginBottom: 6, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {movie.Name}
          </div>
          <Tag color={detail === NOT_RATED ? undefined : 'blue'}>{detail}</Tag>
        </div>
      </div>
    ) : (
      <Text style={{ color: 'var(--text-muted)' }}>No data</Text>
    )}
  </div>
);

interface MiniChartCardProps {
  title: string;
  height: number;
  children: React.ReactNode;
}

// A Dashboard chart card (`dashboard-chart-access`): the chart reports its figures here, so the card
// offers the same "Show data" table as Stats (rows drill down from the keyboard) and the click hint.
// No CSV/PNG: those stay on Stats.
const MiniChartCard: React.FC<MiniChartCardProps> = ({ title, height, children }) => {
  const { source, setSource, showData, toggleData, table, tableId } = useChartDataPanel();
  return (
    <div style={{ ...getCardStyle(), padding: SPACING.xl, height: '100%' }}>
      <Text style={{ color: 'var(--text-secondary)', fontSize: FONT_SIZE.label, display: 'block', marginBottom: SPACING.md }}>{title}</Text>
      {/* Names the chart canvas inside (role="img", B228) and collects its figures. */}
      <ChartTitleContext.Provider value={title}>
        <ChartTableContext.Provider value={setSource}>
          <div style={{ height }}>{children}</div>
        </ChartTableContext.Provider>
      </ChartTitleContext.Provider>
      {source && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: SPACING.sm, marginTop: SPACING.sm }}>
          <ChartHint source={source} />
          <ChartDataToggle open={showData} onToggle={toggleData} controls={tableId} />
        </div>
      )}
      {table && <ChartDataTable id={tableId} title={title} table={table} compact />}
    </div>
  );
};

const CtaCard: React.FC<{ title: string; text: string; buttonText: string; icon: React.ReactNode; primary?: boolean; onClick: () => void }> = ({
  title, text, buttonText, icon, primary, onClick,
}) => (
  <div style={{ ...getCardStyle(), padding: SPACING.xxl, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: SPACING.lg, flexWrap: 'wrap', height: '100%' }}>
    <div>
      {/* h3 inside its section's h2. */}
      <Title level={3} style={{ color: 'var(--text-primary)', margin: 0 }}>{title}</Title>
      <Text style={{ color: 'var(--text-secondary)' }}>{text}</Text>
    </div>
    <Button type={primary ? 'primary' : 'default'} icon={icon} onClick={onClick}>
      {buttonText}
    </Button>
  </div>
);

const Dashboard: React.FC = () => {
  const { movies, loading, error, refetch } = useMovies();
  const { isDark } = useTheme();
  const navigate = useNavigate();
  const drillDown = useDrillDown();
  const { openMovie, loadErrorAlert, drawer } = useLazyMovieDrawer();
  const screens = Grid.useBreakpoint();
  const miniChartHeight = screens.md ? 240 : 180;
  // The doughnut's bottom legend wraps to several rows on phones; give it room so no row is dropped.
  const genreChartHeight = screens.md ? miniChartHeight : 280;

  // Today's date decides which films count as released. Read once per visit (a lazy initializer, so
  // render stays pure): a Dashboard left open past midnight keeps yesterday's cut until it remounts.
  const [today] = useState(() => new Date());
  // Every figure comes from the pure computeDashboard (unit-tested); the chart datasets are built from
  // it in the same memo.
  const { stats, highlights, recent: recentMovies, watchPool, yearLabels, yearTrendData, genreCounts, ratingBucketData } = useMemo(() => {
    const data = computeDashboard(movies, today);
    return {
      ...data,
      yearLabels: data.trend.years.map(String),
      yearTrendData: {
        // A continuous span of years (zero-filled), so the axis and title stay honest.
        labels: data.trend.years.map(String),
        datasets: [{
          label: 'Movies Released',
          data: data.trend.counts,
          borderColor: CHART_PRIMARY,
          backgroundColor: withAlpha(CHART_PRIMARY, 0.15),
          fill: true,
        }],
      } satisfies ChartData<'line'>,
      // 0 = unrated: skipped in the counts and excluded by the Movies vote filter, so counts match drill-downs.
      ratingBucketData: {
        labels: RATING_BUCKETS.map((b) => b.label),
        datasets: [{ label: 'Movies', data: data.ratingCounts, backgroundColor: CHART_PALETTE[1] }],
      } satisfies ChartData<'bar'>,
    };
  }, [movies, today]);
  // Its own memo: only the "Other" grey depends on the theme, so a theme switch doesn't recompute the figures.
  const genreDoughnutData = useMemo(() => makeDoughnut(genreCounts, 'Genres', isDark), [genreCounts, isDark]);

  const latestAddition = lastAdded(movies);
  // The last pick, so pressing again opens a different film.
  const [lastPickId, setLastPickId] = useState<string | undefined>(undefined);
  const pickSomethingToWatch = () => {
    const pick = pickToWatch(watchPool, Math.random, lastPickId);
    if (!pick) return;
    setLastPickId(pick['Movie ID']);
    openMovie(pick);
  };

  const yearRangeTitle = yearLabels.length
    ? `Movies Released — ${yearLabels[0]}–${yearLabels[yearLabels.length - 1]}`
    : 'Movies Released';

  // Plain functions: the chart wrappers read callbacks at event time (useLatest), so identity doesn't matter.
  const handleGenreClick = (index: number) => {
    const genre = drillableLabelAt(genreDoughnutData.labels, index);
    if (genre) drillDown({ genres: [genre] });
  };
  const isGenreClickable = (index: number) => drillableLabelAt(genreDoughnutData.labels, index) !== null;

  const handleRatingBucketClick = (index: number) => {
    const bucket = RATING_BUCKETS[index];
    if (bucket) drillDown({ voteRange: bucketToRange(bucket, VOTE_STEP, VOTE_MAX) });
  };

  // A zero-filled year or an empty bucket would drill down to an empty list, so it isn't clickable.
  const isYearClickable = (index: number) => Number(yearTrendData.datasets[0]?.data[index] ?? 0) > 0;
  const isRatingBucketClickable = (index: number) => Number(ratingBucketData.datasets[0]?.data[index] ?? 0) > 0;

  const handleYearClick = (index: number) => {
    const year = parseInt(yearLabels[index], 10);
    if (!isNaN(year)) drillDown({ yearRange: [year, year] });
  };

  // Each stat card opens the Stats tab that explains its figure (Stats validates the tab and writes ?tab=).
  // Total Movies goes to Overview, not /movies: a bare /movies restores the session's saved filters.
  const openStatsTab = (tab: TabKey) => navigate('/stats', { state: { tab } });

  // Top Rated, Most Voted, Newest Release, Last Added: each opens its movie's details.
  const highlightCards = [
    { icon: <TrophyOutlined />, label: 'Top Rated', movie: highlights.topRated, detail: highlights.topRated ? (formatVoteBadge(highlights.topRated['Vote Average']) ?? NOT_RATED) : '' },
    { icon: <LikeOutlined />, label: 'Most Voted', movie: highlights.mostVoted, detail: highlights.mostVoted ? formatVoteCount(movieNumbers(highlights.mostVoted).voteCount ?? 0) : '' },
    { icon: <CalendarOutlined />, label: 'Newest Release', movie: highlights.newest, detail: highlights.newest ? formatDateDDMMYYYY(highlights.newest['Release Date']) : '' },
    { icon: <PlusCircleOutlined />, label: 'Last Added', movie: latestAddition, detail: latestAddition ? (addedDate(latestAddition) ?? 'Latest in catalogue') : '' },
  ];

  return (
    <div style={{ padding: SPACING.xxl }}>
      <PageTitle emoji="🏠" title="Dashboard" />
      <LoadingError loading={loading} error={error} onRetry={refetch}>
      <Text style={{ display: 'block', color: 'var(--text-secondary)', marginBottom: SPACING.xxl }}>
        Snapshot of your movie collection — key stats, highlights, and trends at a glance.
      </Text>
      {loadErrorAlert}
      {movies.length === 0 ? (
        <EmptyState
          description="No movies yet — add one to see stats and trends here."
          actionLabel="Go to Movies"
          onAction={() => navigate('/movies')}
        />
      ) : (
      <>
      <DashboardSection title="Overview">
        <Row gutter={[SPACING.lg, SPACING.lg]}>
          <Col xs={24} md={12}>
            <StatCard label="Total Movies" value={stats.totalMovies} icon={<VideoCameraOutlined />} hero onClick={() => openStatsTab('overview')} />
          </Col>
          <Col xs={24} md={12}>
            <Row gutter={[SPACING.lg, SPACING.lg]} style={{ height: '100%' }}>
              <Col xs={24} sm={8}><StatCard label="Average Rating" value={stats.avgRating === null ? '—' : stats.avgRating.toFixed(1)} color="#34d399" suffix={stats.avgRating === null ? undefined : '/ 10'} icon={<StarOutlined />} onClick={() => openStatsTab('ratings')} /></Col>
              <Col xs={24} sm={8}><StatCard label="Average Runtime" value={stats.avgRuntime ?? '—'} color="#a78bfa" suffix={stats.avgRuntime === null ? undefined : 'mins'} icon={<ClockCircleOutlined />} onClick={() => openStatsTab('runtime')} /></Col>
              <Col xs={24} sm={8}>
                <StatCard
                  label="Total Box Office"
                  value={formatRevenue(stats.totalRevenue)}
                  color="#fb923c"
                  icon={<DollarOutlined />}
                  onClick={() => openStatsTab('boxoffice')}
                />
              </Col>
            </Row>
          </Col>
        </Row>
      </DashboardSection>

      <DashboardSection
        title="Highlights"
        action={watchPool.length > 0 && (
          <Button type="link" icon={<ThunderboltOutlined />} onClick={pickSomethingToWatch}>Pick something to watch</Button>
        )}
      >
        <Row gutter={[SPACING.lg, SPACING.lg]}>
          {highlightCards.map((card) => (
            <Col xs={24} sm={12} lg={6} key={card.label}>
              <HighlightCard {...card} onSelect={openMovie} />
            </Col>
          ))}
        </Row>
      </DashboardSection>

      <DashboardSection
        title="Trends & Breakdown"
        action={<Button type="link" icon={<BarChartOutlined />} onClick={() => navigate('/stats')}>Full analytics</Button>}
      >
        <Row gutter={[SPACING.lg, SPACING.lg]}>
          <Col xs={24} lg={12}>
            <MiniChartCard title={yearRangeTitle} height={miniChartHeight}>
              <LineChart data={yearTrendData} isDark={isDark} countAxis onElementClick={handleYearClick} isClickable={isYearClickable} />
            </MiniChartCard>
          </Col>
          <Col xs={24} lg={12}>
            <MiniChartCard title={`Genre Breakdown (Top ${MAX_NAMED_CATEGORIES})`} height={genreChartHeight}>
              <DoughnutChart data={genreDoughnutData} isDark={isDark} onElementClick={handleGenreClick} isClickable={isGenreClickable} />
            </MiniChartCard>
          </Col>
          <Col xs={24} lg={12}>
            <MiniChartCard title="Rating Distribution" height={miniChartHeight}>
              <BarChart data={ratingBucketData} isDark={isDark} countAxis extras={RATING_EXTRAS} onElementClick={handleRatingBucketClick} isClickable={isRatingBucketClickable} />
            </MiniChartCard>
          </Col>
          <Col xs={24} lg={12}>
            <div style={{ ...getCardStyle(), padding: SPACING.xl, height: '100%' }}>
              <Text style={{ color: 'var(--text-secondary)', fontSize: FONT_SIZE.label, display: 'block', marginBottom: SPACING.md }}>
                Recent Releases
              </Text>
              {/* A plain list (antd List is deprecated in v6, B49). Each <li> keeps its list-item role;
                  the clickable control is a real button inside it. A catalogue with no released, dated
                  movie (no parseable Release Date, or only future ones) gets here with nothing to list. */}
              {recentMovies.length === 0 ? (
                <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No released movies yet" />
              ) : (
                <ul className="plain-list" aria-label="Recent releases">
                  {recentMovies.map((movie) => {
                    const date = formatDateDDMMYYYY(movie['Release Date']);
                    const badge = formatVoteBadge(movie['Vote Average']);
                    return (
                      <li key={rowKey(movie)} style={{ padding: '10px 4px', borderBlockEnd: '1px solid var(--glass-border)' }}>
                        <button
                          type="button"
                          className="recent-release-button"
                          // Named by its content (name, date, rating): see HighlightCard (B229).
                          onClick={() => openMovie(movie)}
                          style={{ justifyContent: 'space-between', alignItems: 'center', gap: SPACING.md }}
                        >
                          <span style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                            <PosterThumb movie={movie} width={32} height={48} radius={4} decorative />
                            <span style={{ display: 'block', minWidth: 0 }}>
                              <span style={{ display: 'block', color: 'var(--text-primary)', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {movie.Name}
                              </span>
                              <span style={{ color: 'var(--text-muted)', fontSize: 12, display: 'flex', alignItems: 'center', gap: SPACING.xs }}>
                                <ClockCircleOutlined aria-hidden="true" /> {date}
                              </span>
                            </span>
                          </span>
                          <Tag color={badge ? 'blue' : undefined} style={{ flexShrink: 0 }}>{badge ?? NOT_RATED}</Tag>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </Col>
        </Row>
      </DashboardSection>

      <DashboardSection title="Explore More">
        <Row gutter={[SPACING.lg, SPACING.lg]}>
          <Col xs={24} sm={12}>
            <CtaCard
              title="Browse the full catalogue"
              text="Search and filter every movie"
              buttonText="Go to Movies"
              icon={<UnorderedListOutlined />}
              primary
              onClick={() => navigate('/movies')}
            />
          </Col>
          <Col xs={24} sm={12}>
            <CtaCard
              title="Dive into the analytics"
              text="Charts on people, ratings, runtime, revenue"
              buttonText="Go to Stats"
              icon={<BarChartOutlined />}
              onClick={() => navigate('/stats')}
            />
          </Col>
        </Row>
      </DashboardSection>
      </>
      )}

      {drawer}
      </LoadingError>
    </div>
  );
};

export default Dashboard;
