import React, { useMemo } from 'react';
import { Row, Col } from 'antd';
import type { ChartData } from 'chart.js';
import BarChart from '../Charts/BarChart';
import LineChart from '../Charts/LineChart';
import ChartBlock from './ChartBlock';
import { getCardStyle, CHART_PRIMARY, withAlpha, statValueColor, type StatAccent } from '../../utils/chartTheme';
import { groupByField, topNWithOther, isDrillableLabel, drillableLabelAt, continuousYears, splitNames } from '../../utils/statsHelpers';
import { movieNumbers } from '../../utils/movieNumbers';
import { useDrillDown } from '../../contexts/DrilldownContext';
import { getLanguageName } from '../../utils/languages';
import { useTheme } from '../../contexts/ThemeContext';
import type { Movie } from '../../types/movie';
import { countryCounts, overviewFigures } from '../../utils/overviewFigures';
import { useOpenMovie } from './statsMovie';

interface OverviewTabProps { movies: Movie[] }

interface GroupMetric {
  key: string;
  label: string;
  /** `null` = unknown: shown as "—" with no suffix. */
  value: number | null;
  suffix?: string;
  /** The value's accent; on light its text uses the readable shade (`STAT_ACCENTS`). */
  color: StatAccent;
  noGrouping?: boolean;
  /** Opens what the value names (a film, a year); the value becomes a button. Not for a `null` value. */
  action?: () => void;
}

const MetricGroupCard: React.FC<{ title: string; accentColor: StatAccent; metrics: GroupMetric[]; isDark: boolean; colSpan?: number }> = ({
  title, accentColor, metrics, isDark, colSpan = 12,
}) => (
  <div style={{ ...getCardStyle(), padding: 16, height: '100%', borderTop: `3px solid ${accentColor}` }}>
    <div style={{ color: 'var(--text-secondary)', fontSize: 12, marginBottom: 12 }}>{title}</div>
    <Row gutter={[12, 14]}>
      {metrics.map(({ key, label, value, suffix, color, noGrouping, action }) => {
        const text = value === null ? '—' : noGrouping ? String(value) : value.toLocaleString();
        const content = (
          <>
            {text}
            {/* A real space (not only a margin), so the visible text matches the button's name. */}
            {value !== null && suffix && <>{' '}<span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{suffix}</span></>}
          </>
        );
        const valueStyle = { color: statValueColor(color, isDark), fontWeight: 700, fontSize: 20, lineHeight: 1.2 };
        return (
          <Col span={colSpan} key={key}>
            {action && value !== null ? (
              // Named by the label and the value it shows ("Longest Runtime, 238 mins").
              <button
                type="button"
                className="metric-value-button"
                aria-label={`${label}, ${text}${suffix ? ` ${suffix}` : ''}`}
                onClick={action}
                style={valueStyle}
              >
                {content}
              </button>
            ) : (
              <div style={valueStyle}>{content}</div>
            )}
            <div style={{ color: 'var(--text-secondary)', fontSize: 12 }}>{label}</div>
          </Col>
        );
      })}
    </Row>
  </div>
);

const OverviewTab: React.FC<OverviewTabProps> = ({ movies }) => {
  const { isDark } = useTheme();
  const openMovie = useOpenMovie();
  // Final values at once (`stats-overview-honest`): no count-up, so a scope change shows the new
  // values directly and a screen reader never reads a number mid-count.
  const figures = useMemo(() => overviewFigures(movies), [movies]);
  const { earliest, latest, totalRuntime } = figures;

  const catalogueCounts = useMemo(() => {
    const languages = new Set<string>();
    const genres = new Set<string>();
    const directors = new Set<string>();
    movies.forEach((m) => {
      if (m.Language) languages.add(m.Language);
      if (m.Director) directors.add(m.Director);
      splitNames(m.Genres).forEach((g) => genres.add(g));
    });
    return { languages: languages.size, genres: genres.size, directors: directors.size };
  }, [movies]);

  // Per-year counts (no spread into Math.min/max, which throws RangeError on a very large catalogue).
  const byYear = useMemo(() => {
    const counts = new Map<number, number>();
    for (const m of movies) {
      const y = movieNumbers(m).year;
      if (y !== null) counts.set(y, (counts.get(y) ?? 0) + 1);
    }
    return counts;
  }, [movies]);

  const drillDown = useDrillDown();

  // One film → its drawer; several sharing the runtime → the Movies list of them (runtime is whole
  // minutes, so the inclusive range is exact). Drill-downs stay inside the Stats scope.
  const runtimeAction = (films: Movie[], minutes: number | null) => {
    if (minutes === null) return undefined;
    return films.length === 1 ? () => openMovie(films[0]) : () => drillDown({ runtimeRange: [minutes, minutes] });
  };
  const yearAction = (year: number | null) => (year === null ? undefined : () => drillDown({ yearRange: [year, year] }));
  const round1 = (v: number | null, per: number) => (v === null ? null : Math.round((v / per) * 10) / 10);

  const { languageBarData, languageCodes } = useMemo(() => {
    const g = topNWithOther(groupByField(movies, 'Language'));
    const codes = Object.keys(g);
    const labels = codes.map((c) => (isDrillableLabel(c) ? getLanguageName(c) : c));
    const data: ChartData<'bar'> = { labels, datasets: [{ label: 'Movies', data: Object.values(g), backgroundColor: CHART_PRIMARY }] };
    return { languageBarData: data, languageCodes: codes };
  }, [movies]);

  // Co-productions count toward each country. One series, so one colour (the axis names each bar).
  const countryBarData = useMemo<ChartData<'bar'>>(() => {
    const counts = countryCounts(movies);
    return { labels: Object.keys(counts), datasets: [{ label: 'Movies', data: Object.values(counts), backgroundColor: CHART_PRIMARY }] };
  }, [movies]);

  // Every year from the earliest to the latest dated release, 0 for gap years; undated movies are
  // left off (they still count in Total Movies). Zero years aren't drill-down targets.
  const { yearLineData, yearLabels, yearCounts } = useMemo(() => {
    const years = continuousYears(earliest, latest);
    const labels = years.map(String);
    const counts = years.map((y) => byYear.get(y) ?? 0);
    const data: ChartData<'line'> = {
      labels,
      datasets: [{
        label: 'Movies Released',
        data: counts,
        borderColor: CHART_PRIMARY,
        backgroundColor: withAlpha(CHART_PRIMARY, 0.15),
        fill: true,
      }],
    };
    return { yearLineData: data, yearLabels: labels, yearCounts: counts };
  }, [byYear, earliest, latest]);

  // Plain functions: the chart wrappers read callbacks at event time and only call onElementClick
  // for elements isClickable accepts, so neither identity nor a second guard is needed.
  const handleLanguageClick = (index: number) => {
    const code = drillableLabelAt(languageCodes, index);
    if (code) drillDown({ languages: [code] });
  };
  const isLanguageClickable = (index: number) => drillableLabelAt(languageCodes, index) !== null;

  const handleCountryClick = (index: number) => {
    const country = drillableLabelAt(countryBarData.labels, index);
    if (country) drillDown({ countries: [country] });
  };
  const isCountryClickable = (index: number) => drillableLabelAt(countryBarData.labels, index) !== null;

  const isYearClickable = (index: number) => (yearCounts[index] ?? 0) > 0;
  const handleYearClick = (index: number) => {
    const year = parseInt(yearLabels[index], 10);
    drillDown({ yearRange: [year, year] });
  };

  return (
    <>
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} lg={6}>
          <MetricGroupCard
            title="Movies"
            accentColor="#818cf8"
            isDark={isDark}
            colSpan={24}
            metrics={[
              { key: 'total', label: 'Total Movies', value: movies.length, color: '#818cf8' },
              { key: 'earliest', label: 'Earliest Release', value: earliest, color: '#34d399', noGrouping: true, action: yearAction(earliest) },
              { key: 'latest', label: 'Latest Release', value: latest, color: '#f472b6', noGrouping: true, action: yearAction(latest) },
            ]}
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <MetricGroupCard
            title="Runtime"
            accentColor="#a78bfa"
            isDark={isDark}
            colSpan={24}
            metrics={[
              { key: 'avg', label: 'Average Runtime', value: figures.avgRuntime === null ? null : Math.round(figures.avgRuntime), suffix: 'mins', color: '#a78bfa' },
              {
                key: 'longest', label: 'Longest Runtime', value: figures.longest, suffix: 'mins', color: '#34d399',
                action: runtimeAction(figures.longestFilms, figures.longest),
              },
              {
                key: 'shortest', label: 'Shortest Runtime', value: figures.shortest, suffix: 'mins', color: '#f472b6',
                action: runtimeAction(figures.shortestFilms, figures.shortest),
              },
            ]}
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <MetricGroupCard
            title="Total runtime"
            accentColor="#fb923c"
            isDark={isDark}
            metrics={[
              // The sum of the scope's runtimes: a catalogue figure, not time watched.
              { key: 'mins', label: 'Minutes', value: totalRuntime === null ? null : Math.round(totalRuntime), suffix: 'mins', color: '#fb923c' },
              { key: 'hrs', label: 'Hours', value: round1(totalRuntime, 60), suffix: 'hrs', color: '#38bdf8' },
              { key: 'days', label: 'Days', value: round1(totalRuntime, 1440), suffix: 'days', color: '#fbbf24' },
              { key: 'yrs', label: 'Years', value: round1(totalRuntime, 525600), suffix: 'yrs', color: '#e879f9' },
            ]}
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <MetricGroupCard
            title="Catalogue"
            accentColor="#22d3ee"
            isDark={isDark}
            colSpan={24}
            metrics={[
              { key: 'languages', label: 'Languages', value: catalogueCounts.languages, color: '#22d3ee' },
              { key: 'genres', label: 'Genres', value: catalogueCounts.genres, color: '#a3e635' },
              { key: 'directors', label: 'Directors', value: catalogueCounts.directors, color: '#f87171' },
            ]}
          />
        </Col>
      </Row>
      <Row gutter={[24, 24]}>
        <Col xs={24} lg={12}>
          <ChartBlock title="Movies by Language" height={360} isDark={isDark}><BarChart data={languageBarData} isDark={isDark} countAxis onElementClick={handleLanguageClick} isClickable={isLanguageClickable} /></ChartBlock>
        </Col>
        <Col xs={24} lg={12}>
          <ChartBlock title="Movies by Country" height={360} isDark={isDark}><BarChart data={countryBarData} isDark={isDark} countAxis onElementClick={handleCountryClick} isClickable={isCountryClickable} /></ChartBlock>
        </Col>
        <Col xs={24}>
          <ChartBlock title="Movies Released per Year" height={360} isDark={isDark}><LineChart data={yearLineData} isDark={isDark} countAxis onElementClick={handleYearClick} isClickable={isYearClickable} /></ChartBlock>
        </Col>
      </Row>
    </>
  );
};

export default OverviewTab;
