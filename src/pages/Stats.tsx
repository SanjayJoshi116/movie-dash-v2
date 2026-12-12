import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Typography, Tabs, Button, Alert } from 'antd';
import { Link, useLocation, useNavigate } from 'react-router';
import { useMovies } from '../hooks/useMovies';
import { useTheme } from '../contexts/ThemeContext';
import OverviewTab from '../components/StatsTabs/OverviewTab';
import PeopleTab from '../components/StatsTabs/PeopleTab';
import RatingsTab from '../components/StatsTabs/RatingsTab';
import RuntimeTab from '../components/StatsTabs/RuntimeTab';
import ExploreTab from '../components/StatsTabs/ExploreTab';
import BoxOfficeTab from '../components/StatsTabs/BoxOfficeTab';
import LoadingError from '../components/LoadingError';
import RangeSlider from '../components/RangeSlider';
import EmptyState from '../components/EmptyState';
import ActiveFilters from '../components/ActiveFilters';
import { DrilldownScopeProvider } from '../contexts/DrilldownContext';
import { filtersFromAddress } from '../hooks/usePersistedFilters';
import { getCardStyle } from '../utils/chartTheme';
import { clampRange, computeFilterSpans } from '../utils/filterSpans';
import { canonicalSearch, filtersToSearch, statsSearch, DEFAULT_STATS_TAB } from '../utils/filterUrl';
import { filterMovies } from '../utils/filterMovies';
import { buildFilterChips, displayFacetValue, formatMovieCount, isFiltersActive } from '../utils/filterChips';
import { LIST_FACETS } from '../utils/filterFacets';
import { DEFAULT_FILTERS, type FilterState, type ListFilterKey, type Movie } from '../types/movie';
import PageTitle from '../components/PageTitle';
import { StatsMovieContext } from '../components/StatsTabs/statsMovie';
import { StatsScopeLabelContext } from '../components/Charts/chartTitle';
import { useLazyMovieDrawer } from '../hooks/useLazyMovieDrawer';
import type { ListFacet } from '../utils/filterFacets';

/** "Comedy within Drama or Horror can't be opened as Movies filters. …" (`mergeDrilldown`'s `inexpressible`). */
function inexpressibleMessage(facet: ListFacet, value: string, scopeValues: string[]): string {
  const within = scopeValues.map((v) => displayFacetValue(facet, v)).join(' or ');
  return `${displayFacetValue(facet, value)} within ${within} can't be opened as Movies filters. `
    + `Narrow the ${facet.label} scope to one value first.`;
}

const { Text } = Typography;

const TAB_KEYS = ['overview', 'people', 'ratings', 'runtime', 'boxoffice', 'explore'] as const;
/** A Stats tab, as `location.state.tab` and `?tab=` name it (Dashboard's stat cards link with it). */
export type TabKey = typeof TAB_KEYS[number];

/** Each tab: its name (label and the start of the browser tab title, `page-outline-and-titles`), emoji and body. */
const TABS: Record<TabKey, { name: string; emoji: string; Body: React.FC<{ movies: Movie[] }> }> = {
  overview:  { name: 'Overview',   emoji: '📊', Body: OverviewTab },
  people:    { name: 'People',     emoji: '🎬', Body: PeopleTab },
  ratings:   { name: 'Ratings',    emoji: '⭐', Body: RatingsTab },
  runtime:   { name: 'Runtime',    emoji: '⏱', Body: RuntimeTab },
  boxoffice: { name: 'Box Office', emoji: '💰', Body: BoxOfficeTab },
  explore:   { name: 'Explore',    emoji: '🔭', Body: ExploreTab },
};

function isTabKey(value: unknown): value is TabKey {
  return typeof value === 'string' && (TAB_KEYS as readonly string[]).includes(value);
}

const Stats: React.FC = () => {
  const { movies, loading, error, refetch } = useMovies();
  const { isDark } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  /** The Release Year Range card: its slider takes focus when the last scope chip goes. */
  const yearCardRef = useRef<HTMLDivElement>(null);
  // The tab is the address, read on every render like the scope: a nav link to ?tab=overview moves a
  // healthy page too (B262). Drill-down hand-off (location.state, gone once the effect below REPLACEs)
  // wins, then ?tab=, then Overview — an unknown key from either source falls through instead of
  // rendering a tab bar with nothing selected.
  const fromState = (location.state as { tab?: string } | null)?.tab;
  const fromUrl = new URLSearchParams(location.search).get('tab');
  const activeTab: TabKey = isTabKey(fromState) ? fromState : isTabKey(fromUrl) ? fromUrl : DEFAULT_STATS_TAB;

  // The scope is the address (`stats-scope-in-address`): the Movies filter format, read on every
  // render rather than copied into state, so Back/Forward and reload need no sync. Edits REPLACE.
  // Parsed from the address without `tab`, so a tab switch keeps the same scope object (and the
  // tabs keep the same scoped array instead of recomputing every chart).
  const scopeSearch = useMemo(() => {
    const params = new URLSearchParams(location.search);
    params.delete('tab');
    return params.toString();
  }, [location.search]);
  const scope = useMemo(
    () => filtersFromAddress(scopeSearch, DEFAULT_FILTERS) ?? DEFAULT_FILTERS,
    [scopeSearch],
  );

  // Same year bounds as the Movies year slider.
  const { yearMin, yearMax } = useMemo(() => computeFilterSpans(movies), [movies]);

  // The shown range stays inside the data (no overlap or the full span → none). Only once there is
  // data: while loading (or with an empty catalogue) the address's range is kept as it is.
  const hasData = !loading && movies.length > 0;
  // Memoized: a clamped range is a new array, which would otherwise refilter every render until
  // the address catches up.
  const shownYear = useMemo(
    () => (hasData ? clampRange(scope.yearRange, yearMin, yearMax, true) : scope.yearRange),
    [hasData, scope.yearRange, yearMin, yearMax],
  );
  const shownSpan = shownYear ?? [yearMin, yearMax];
  const shownScope = useMemo<FilterState>(
    () => (shownYear === scope.yearRange ? scope : { ...scope, yearRange: shownYear }),
    [scope, shownYear],
  );
  const scoped = isFiltersActive(shownScope);
  // The scope without its year range: the chips (the range stays on its slider).
  const otherScope = useMemo<FilterState>(() => ({ ...shownScope, yearRange: null }), [shownScope]);

  // Keep the address equal to the shown tab and scope from the first render (after a Dashboard
  // hand-off, an invalid ?tab=, or a clamped range), REPLACing the entry. Writes the URL (an external
  // system), not React state, so it's a legitimate effect.
  const target = statsSearch(activeTab, shownScope);
  useEffect(() => {
    if (canonicalSearch(location.search) === target) return;
    navigate({ search: `?${target}` }, { replace: true });
  }, [target, location.search, navigate]);

  const setScope = (next: FilterState) => {
    navigate({ search: `?${statsSearch(activeTab, next)}` }, { replace: true });
  };

  const handleTabChange = (key: string) => {
    if (isTabKey(key)) navigate({ search: `?${statsSearch(key, shownScope)}` }, { replace: true });
  };

  // A drill-down Movies filters can't express (`mergeDrilldown`): explained above the tabs until the
  // scope changes (it is kept with the scope it was raised in) or the user closes it.
  const scopeKey = filtersToSearch(shownScope);
  const [notice, setNotice] = useState<{ text: string; scopeKey: string } | null>(null);
  // Stable per scope: it is part of the drill-down context every chart reads.
  const handleInexpressible = useCallback((key: ListFilterKey, value: string) => {
    const facet = LIST_FACETS.find((f) => f.key === key)!;
    setNotice({ text: inexpressibleMessage(facet, value, shownScope[key]), scopeKey });
  }, [shownScope, scopeKey]);
  // Dropped (not just hidden) when the scope changes, so returning to that scope doesn't bring it back (B287).
  if (notice && notice.scopeKey !== scopeKey) setNotice(null);
  const noticeText = notice?.scopeKey === scopeKey ? notice.text : null;

  const { openMovie, loadErrorAlert, drawer } = useLazyMovieDrawer();

  const scopedMovies = useMemo<Movie[]>(
    () => (scoped ? filterMovies(movies, shownScope, shownScope.search) : movies),
    [movies, shownScope, scoped],
  );

  // The scope as one line for exported chart images (`stats-chart-data`): the year span, the count,
  // then the other scope filters as their chips read.
  const scopeLabel = [
    shownSpan.join('–'),
    formatMovieCount(scopedMovies.length),
    ...buildFilterChips(otherScope, () => {}).map((c) => c.label),
  ].join(' · ');
  const countText = formatMovieCount(scopedMovies.length);

  // Memoized on the scoped movies, so the page's own state (drawer, notice) doesn't re-render every
  // visited tab's charts.
  const tabItems = useMemo(() => TAB_KEYS.map((key) => {
    const { name, emoji, Body } = TABS[key];
    return { key, label: <><span aria-hidden="true">{emoji} </span>{name}</>, children: <Body movies={scopedMovies} /> };
  }), [scopedMovies]);

  return (
    <div style={{ padding: 24 }}>
      {/* The tab name leads the browser tab title only once the tabs show (not while loading or on an error). */}
      <PageTitle emoji="📊" title="Statistics Dashboard" context={!loading && !error && movies.length > 0 ? TABS[activeTab].name : undefined} />
      <LoadingError loading={loading} error={error} onRetry={refetch}>
      <Text style={{ display: 'block', color: 'var(--text-secondary)', marginBottom: 24 }}>
        Deep-dive charts and breakdowns across ratings, people, runtime, box office, and more.
      </Text>
      {movies.length === 0 ? (
        <EmptyState description="No movies yet — add one to see analytics here." actionLabel="Go to Movies" onAction={() => navigate('/movies')} />
      ) : (
      <>
      <div ref={yearCardRef} style={{ ...getCardStyle(), padding: '16px 24px', marginBottom: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
          <Text style={{ color: 'var(--text-secondary)', fontSize: 12, fontWeight: 700, letterSpacing: 0.6, textTransform: 'uppercase' }}>
            Release Year Range
          </Text>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Text style={{ color: 'var(--text-primary)', fontSize: 12 }}>
              {shownSpan.join(' – ')} · {scoped ? (
                // Opens Movies listing the same movies. Only while scoped: a bare /movies would
                // restore the session's saved filters instead of listing everything.
                <Link to={{ pathname: '/movies', search: `?${scopeKey}` }}>{countText}</Link>
              ) : countText}
            </Text>
            {shownYear !== null && (
              <Button size="small" onClick={() => setScope({ ...shownScope, yearRange: null })}>Reset</Button>
            )}
          </div>
        </div>
        {/* Commits on release: re-scoping recomputes every visited tab's charts, so not per drag tick. */}
        <RangeSlider
          label="Release year"
          min={yearMin}
          max={yearMax}
          value={shownSpan}
          disabled={yearMin === yearMax}
          onCommit={([lo, hi]) => setScope({ ...shownScope, yearRange: lo <= yearMin && hi >= yearMax ? null : [lo, hi] })}
          tooltip={{ formatter: (v) => v }}
        />
      </div>
      {/* The scope's other filters, as the Movies chips; the year range stays on its slider. */}
      <ActiveFilters
        filters={otherScope}
        onChange={(next) => setScope({ ...next, yearRange: shownScope.yearRange })}
        onClearAll={() => setScope(DEFAULT_FILTERS)}
        // With no chip left, keyboard focus goes to the Release year minimum handle, not the page body.
        focusWhenEmpty={() => yearCardRef.current?.querySelector<HTMLElement>('[role="slider"]')?.focus()}
      />
      {loadErrorAlert}
      {noticeText && (
        <Alert type="info" showIcon title={noticeText} closable={{ onClose: () => setNotice(null) }} style={{ marginBottom: 16 }} />
      )}
      {scopedMovies.length === 0 ? (
        // activeTab and ?tab= stay as they are, so clearing the scope brings back the same tab.
        <EmptyState description="No movies match this scope" actionLabel="Clear scope" onAction={() => setScope(DEFAULT_FILTERS)} />
      ) : (
        <StatsMovieContext.Provider value={openMovie}>
        <StatsScopeLabelContext.Provider value={scopeLabel}>
        <DrilldownScopeProvider scope={shownScope} onInexpressible={handleInexpressible}>
        <Tabs
          activeKey={activeTab}
          onChange={handleTabChange}
          items={tabItems}
          size="large"
          style={{ color: isDark ? '#fff' : '#1e1e3f' }}
        />
        </DrilldownScopeProvider>
        </StatsScopeLabelContext.Provider>
        </StatsMovieContext.Provider>
      )}
      </>
      )}
      {/* Outside DrilldownScopeProvider: the drawer's tag drill-downs describe the film, not a
          chart, so they are not limited by the Stats scope. */}
      {drawer}
      </LoadingError>
    </div>
  );
};

export default Stats;
