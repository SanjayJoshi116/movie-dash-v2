import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { Button, Segmented, Input, Badge, Typography, Grid, Tooltip, Popconfirm, Alert } from 'antd';
import { NavigationType, useLocation, useNavigate, useNavigationType } from 'react-router';
import { BarChartOutlined, DownloadOutlined, SearchOutlined, FilterOutlined, PlusOutlined, SaveOutlined, SyncOutlined, DeleteOutlined } from '@ant-design/icons';
import { useMovies } from '../hooks/useMovies';
import { useDebounce } from '../hooks/useDebounce';
import { usePersistedFilters, filtersFromAddress } from '../hooks/usePersistedFilters';
import { canonicalSearch, hasSortParam, isAddressableMovieId, movieIdFromSearch, moviesSearch, sortFromSearch, statsSearch } from '../utils/filterUrl';
import { usePersistedSort } from '../hooks/usePersistedSort';
import { isSortColumnHidden, sortMoviesBy } from '../utils/movieSorts';
import FiltersDrawer from '../components/FiltersDrawer';
import ActiveFilters from '../components/ActiveFilters';
import MovieTable from '../components/MovieTable';
import MovieCardGrid from '../components/MovieCardGrid';
import MovieDrawer, { type DrawerBrowse } from '../components/MovieDrawer';
import AddMovieModal from '../components/AddMovieModal';
import LoadingError from '../components/LoadingError';
import { formatMovieCount, isFiltersActive } from '../utils/filterChips';
import { exportMoviesToCsv } from '../utils/exportCsv';
import { filterMovies } from '../utils/filterMovies';
import { computeFilterSpans, clampFiltersToSpans } from '../utils/filterSpans';
import { DEFAULT_FILTERS, type FilterState, type Movie } from '../types/movie';
import type { BulkDeleteResponse, IdsRequest, RefreshResponse, RefreshStatus } from '../types/api';
import PageTitle from '../components/PageTitle';
import { movieNumbers } from '../utils/movieNumbers';
import { useTheme } from '../contexts/ThemeContext';
import { THEME } from '../theme/tokens';
import { PREF_KEYS, readPref, writePref } from '../utils/preferences';
import { serverErrorMessage } from '../utils/httpError';
import { postJson } from '../utils/api';

/** Marks a history entry the drawer was opened on, so closing it can go back. */
const MOVIE_OPENED = 'movieOpened';

const { Text } = Typography;

const VIEWS = ['table', 'grid'] as const;
type View = (typeof VIEWS)[number];

// Blank (or whitespace-only) search = no search, applied at once.
const isEmptySearch = (v: string) => v.trim() === '';
const EXPORT_HINT = 'Downloads the movies currently shown (after search/filters/sort) as a CSV file — not the full dataset.';
// The server's per-request caps (REFRESH_MAX / BULK_DELETE_MAX): a bigger selection is sent in parts.
const REFRESH_CHUNK = 50;
const DELETE_CHUNK = 200;

function chunks<T>(items: readonly T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

interface BulkResult { type: 'success' | 'warning' | 'error'; message: string }

const CATALOGUE_FILE_HINT = 'Downloads src/movies.csv exactly as stored, every row and column — a full backup copy.';

/** An id for one bulk action's chunks (`getRandomValues`, not `randomUUID`: that needs https, and `dev:lan` is plain http). */
function newOperationId(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
}

const Movies: React.FC = () => {
  const { movies, loading, refreshing, error, refetch } = useMovies();
  const screens = Grid.useBreakpoint();
  const { isDark } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  // The filters the address carries (a drill-down, a bookmark, a reload) are the page's initial
  // filters, so the filters saved earlier in the session never render first; the clamp below then
  // applies to them too. Without filter parameters the session's saved filters are restored.
  const [initialAddressFilters] = useState(() => filtersFromAddress(location.search, DEFAULT_FILTERS));
  const [filters, setFilters] = usePersistedFilters(DEFAULT_FILTERS, initialAddressFilters);
  // One sort for table and grid (`movies-sort-model`), from the address or the session like the filters.
  const [sort, setSort] = usePersistedSort(location.search);
  // The view chosen last in this browser; until the user picks one, phones get the grid (below).
  const [savedView] = useState(() => readPref(PREF_KEYS.moviesView, VIEWS));
  const [view, setView] = useState<View>(savedView ?? 'table');
  const [viewDefaulted, setViewDefaulted] = useState(savedView !== null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filtersButtonRef = useRef<HTMLButtonElement>(null);
  const [addMovieOpen, setAddMovieOpen] = useState(false);
  // Table rows ticked for a bulk action; the per-movie outcome of the last one.
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkBusy, setBulkBusy] = useState<'refresh' | 'delete' | null>(null);
  const [bulkResult, setBulkResult] = useState<BulkResult | null>(null);

  // Once the catalogue has loaded, clamp ranges restored from sessionStorage (or a drill-down preset) to the current data
  // span (it may have changed since they were saved). Render-phase, once per mount — not an effect.
  const [rangesClamped, setRangesClamped] = useState(false);
  if (!rangesClamped && !loading && movies.length > 0) {
    setRangesClamped(true);
    const clamped = clampFiltersToSpans(filters, computeFilterSpans(movies));
    if (clamped !== filters) setFilters(clamped);
  }

  if (!viewDefaulted && screens.sm !== undefined) {
    setViewDefaulted(true);
    if (!screens.sm) setView('grid');
  }

  // Typing is debounced; clearing applies at once, so the old search never filters an empty box. A
  // search taken from the address (Back/Forward, a link) applies at once too: otherwise the address
  // sync below would write the previous search into that history entry for 300 ms.
  const [addressSearch, setAddressSearch] = useState<string | null>(null);
  const debouncedSearch = useDebounce(filters.search, 300, (v) => isEmptySearch(v) || v === addressSearch);
  // Surrounding whitespace never affects matching; the input keeps what the user typed.
  const searchTerm = debouncedSearch.trim();
  // Changes whenever the effective filters do (debounced search) — the views reset to page 1 on it.
  const filtersKey = useMemo(() => JSON.stringify({ ...filters, search: searchTerm }), [filters, searchTerm]);
  // The filters the list applies: a new object only when `filtersKey` changes, so typing doesn't
  // refilter on each keystroke and a new filter field needs no extra dependency.
  const appliedFilters = useMemo(() => JSON.parse(filtersKey) as FilterState, [filtersKey]);
  const resultsFiltered = isFiltersActive(appliedFilters);
  const filtersActive = isFiltersActive(filters);

  // The address always shows the filters (`filters-in-url`), with the debounced search, and the sort,
  // so it can be bookmarked or reloaded. Address → state: an address this page didn't write
  // (Back/Forward between two Movies entries, a link to /movies?… while here) applies its filters and
  // sort; a bare /movies keeps them.
  // The open movie lives in the address (`movie-drawer-navigation`): opening pushes `movie=<id>`, so
  // Back closes the drawer and a reload or bookmark reopens it. Once the catalogue has loaded, an id it
  // doesn't hold is dropped from the address (by the sync below) with a notice.
  // The first row with an id wins, as on the server (`store.get(id)`).
  const movieById = useMemo(() => {
    const byId = new Map<string, Movie>();
    for (const m of movies) if (!byId.has(m['Movie ID'])) byId.set(m['Movie ID'], m);
    return byId;
  }, [movies]);
  const addressMovieId = movieIdFromSearch(location.search);
  // Settled = loaded and no refresh in flight: a film just imported (Add Movie's "View") may not be in
  // `movies` until its refresh lands, so it isn't "not found" before then.
  const catalogueSettled = !loading && !error && !refreshing;
  const addressMovie = addressMovieId ? movieById.get(addressMovieId) ?? null : null;
  const movieId = addressMovieId && (addressMovie || !catalogueSettled) ? addressMovieId : null;
  const [notFoundId, setNotFoundId] = useState<string | null>(null);
  if (catalogueSettled && addressMovieId && !addressMovie && notFoundId !== addressMovieId) setNotFoundId(addressMovieId);
  // A row its id can't name in the address (blank, a space, over 32 characters, or a duplicate id of
  // an earlier row) opens from here instead: no `movie=`, so Back doesn't close it.
  const [localMovie, setLocalMovie] = useState<Movie | null>(null);
  const openMovie = addressMovie ?? localMovie;
  // The open movie leads the browser tab title: "Heat (1995) · Movies · MovieDash" (`page-outline-and-titles`).
  const openMovieYear = openMovie ? movieNumbers(openMovie).year : null;
  const titleContext = openMovie ? (openMovieYear === null ? openMovie.Name : `${openMovie.Name} (${openMovieYear})`) : undefined;
  const filtersSearch = moviesSearch(filters, searchTerm, sort, movieId);
  const navigationType = useNavigationType();
  const [prevAddress, setPrevAddress] = useState(location.search);
  if (location.search !== prevAddress) {
    setPrevAddress(location.search);
    // Only a PUSH or POP (a drill-down, a link, Back/Forward) brings filters from outside. A REPLACE is
    // this page's own address sync — possibly a late one, written for a search the box has since moved
    // on from (B316), which must not be re-applied — or a same-URL link, which changes nothing.
    const external = navigationType !== NavigationType.Replace && canonicalSearch(location.search) !== filtersSearch;
    const fromAddress = external ? filtersFromAddress(location.search, DEFAULT_FILTERS) : null;
    if (fromAddress) {
      // New filters from the address (a drill-down from the drawer's tags, Back/Forward): a drawer
      // opened from local state belonged to the old list, so it closes (B284).
      setLocalMovie(null);
      setAddressSearch(fromAddress.search);
      setFilters(movies.length > 0 ? clampFiltersToSpans(fromAddress, computeFilterSpans(movies)) : fromAddress);
    }
    if (external && (fromAddress || hasSortParam(location.search))) {
      setSort(sortFromSearch(location.search));
    }
  }
  // A sort on a table column hidden at this width would keep ordering the rows (and the export)
  // unseen: clear it. Render-phase, so it stays cleared when the window widens again.
  // On the first render a phone without a saved view still reads 'table' (the grid default is applied
  // above, render-phase), so check the view that will actually show.
  const shownView: View = !viewDefaulted && screens.sm === false ? 'grid' : view;
  if (shownView === 'table' && sort && isSortColumnHidden(sort.field, screens)) setSort(null);
  // State → address: replace, so filter edits add no history entries (syncing the URL is
  // external-system work, hence an effect — like Stats' ?tab=).
  useEffect(() => {
    if (canonicalSearch(location.search) === filtersSearch) return;
    // The '?' is ours to add: React Router keeps an object's `search` as given (a bare one broke the URL).
    // Keeps the entry's state: it marks a drawer-opening entry, which closing goes back from.
    navigate({ search: filtersSearch ? `?${filtersSearch}` : '' }, { replace: true, state: location.state });
  }, [filtersSearch, location.search, location.state, navigate]);

  // A new search/filter clears the selection: ticked rows could otherwise be acted on unseen.
  const [prevFiltersKey, setPrevFiltersKey] = useState(filtersKey);
  if (filtersKey !== prevFiltersKey) {
    setPrevFiltersKey(filtersKey);
    if (selectedIds.length > 0) setSelectedIds([]);
  }
  // Rows removed meanwhile (another tab, the drawer) drop out of the selection.
  const selected = useMemo(() => selectedIds.filter((id) => movieById.has(id)), [selectedIds, movieById]);
  const nameList = (ids: string[]) => ids.map((id) => movieById.get(id)?.Name ?? id).join(', ');

  // Opening adds a history entry (marked, so closing can go back to it); stepping and closing an
  // address-opened movie replace the entry.
  // Stable while the address inputs are, so the table's columns memo isn't rebuilt on every render.
  const movieAddress = useCallback((id: string | null) => {
    const search = moviesSearch(filters, searchTerm, sort, id);
    return search ? `?${search}` : '';
  }, [filters, searchTerm, sort]);
  const movieHref = useCallback((movie: Movie) => `/movies${movieAddress(movie['Movie ID'])}`, [movieAddress]);
  // Rows, cards and Add Movie's "View" all open a movie here.
  const openMovieById = (id: string) => {
    setLocalMovie(null);
    // Opening a movie answers a stale "Movie not found" notice (B286).
    setNotFoundId(null);
    navigate({ search: movieAddress(id) }, { state: { [MOVIE_OPENED]: true } });
  };
  /** Whether `movie` can be opened by its address (its id names it, and names no earlier row). */
  const addressable = (movie: Movie) => isAddressableMovieId(movie['Movie ID']) && movieById.get(movie['Movie ID']) === movie;
  const handleOpenMovie = (movie: Movie) => {
    if (addressable(movie)) openMovieById(movie['Movie ID']);
    else {
      setNotFoundId(null);
      setLocalMovie(movie);
    }
  };
  const handleCloseMovie = () => {
    setLocalMovie(null);
    if (!addressMovieId) return;
    // Back only while this entry still names the movie it was pushed for: the flag survives the sync
    // REPLACE, so an entry whose `movie=` was dropped (deleted elsewhere) must not go back (B285).
    if ((location.state as Record<string, unknown> | null)?.[MOVIE_OPENED]) navigate(-1);
    else navigate({ search: movieAddress(null) }, { replace: true });
  };

  const finishBulk = (result: BulkResult) => {
    setBulkResult(result);
    setSelectedIds([]);
    setBulkBusy(null);
    refetch();
  };

  const handleBulkRefresh = async () => {
    setBulkBusy('refresh');
    setBulkResult(null);
    const byStatus: Record<RefreshStatus, string[]> = { refreshed: [], not_found: [], failed: [] };
    try {
      // One id for every chunk: the server pins the backup taken before the first one.
      const operation = newOperationId();
      for (const ids of chunks(selected, REFRESH_CHUNK)) {
        const res = await postJson<RefreshResponse>('/api/movies/refresh', { ids, operation } satisfies IdsRequest);
        for (const r of res.results) byStatus[r.status].push(r.id);
      }
    } catch (err) {
      const done = byStatus.refreshed.length ? ` ${byStatus.refreshed.length} refreshed before it stopped.` : '';
      finishBulk({ type: 'error', message: `${serverErrorMessage(err) ?? 'Refresh failed'}.${done}` });
      return;
    }
    const problems = [
      byStatus.failed.length ? `TMDB failed for ${nameList(byStatus.failed)}` : '',
      byStatus.not_found.length ? `not found on TMDB: ${nameList(byStatus.not_found)}` : '',
    ].filter(Boolean).join('; ');
    finishBulk({
      type: problems ? 'warning' : 'success',
      message: `Refreshed ${byStatus.refreshed.length} of ${selected.length} from TMDB.${problems ? ` ${problems[0].toUpperCase()}${problems.slice(1)}.` : ''}`,
    });
  };

  const handleBulkDelete = async () => {
    setBulkBusy('delete');
    setBulkResult(null);
    const deleted: string[] = [];
    try {
      const operation = newOperationId();
      for (const ids of chunks(selected, DELETE_CHUNK)) {
        const res = await postJson<BulkDeleteResponse>('/api/movies/bulk-delete', { ids, operation } satisfies IdsRequest);
        deleted.push(...res.deleted);
      }
    } catch (err) {
      const done = deleted.length ? ` ${deleted.length} deleted before it stopped.` : '';
      finishBulk({ type: 'error', message: `${serverErrorMessage(err) ?? 'Delete failed'}.${done}` });
      return;
    }
    // A missing id was already gone (another tab): same end state, not worth a warning.
    finishBulk({ type: 'success', message: `Deleted ${selected.length} ${selected.length === 1 ? 'movie' : 'movies'}.` });
  };

  const filteredMovies = useMemo<Movie[]>(
    () => filterMovies(movies, appliedFilters, appliedFilters.search),
    [movies, appliedFilters],
  );
  // Both views show (and export) the list in the shared sort's order; unknown values last.
  const sortedMovies = useMemo(() => sortMoviesBy(filteredMovies, sort), [filteredMovies, sort]);

  // Previous/Next in the drawer step through that same order (every page); stepping replaces the
  // entry, so one Back still closes the drawer. Hidden when the open movie isn't in the list.
  const openIndex = openMovie ? sortedMovies.indexOf(openMovie) : -1;
  const stepTo = (index: number) => {
    const next = sortedMovies[index];
    if (!next) return undefined;
    return () => {
      setLocalMovie(addressable(next) ? null : next);
      navigate({ search: movieAddress(addressable(next) ? next['Movie ID'] : null) }, { replace: true, state: location.state });
    };
  };
  const browse: DrawerBrowse | null = openIndex >= 0
    ? { position: `${(openIndex + 1).toLocaleString('en-US')} of ${sortedMovies.length.toLocaleString('en-US')}`, onPrev: stepTo(openIndex - 1), onNext: stepTo(openIndex + 1) }
    : null;

  // "42 of 1,989 movies" while a search/filter applies (the debounced search, like the rows and the
  // export filename), else "1,989 movies".
  const countLabel = resultsFiltered
    ? `${filteredMovies.length.toLocaleString('en-US')} of ${formatMovieCount(movies.length)}`
    : formatMovieCount(movies.length);

  return (
    <div style={{ padding: 24 }}>
      <PageTitle emoji="🎬" title="Movies" context={titleContext} />
      <LoadingError loading={loading} error={error} onRetry={refetch}>
      <Text style={{ display: 'block', color: 'var(--text-secondary)', marginBottom: 24 }}>
        Browse, search, and filter your full movie catalogue in table or grid view.
      </Text>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 16,
          padding: '16px 24px',
          background: 'var(--filters-bg)',
          borderRadius: 12,
          border: '1px solid var(--filters-border)',
          boxShadow: 'var(--glass-shadow)',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <Input
          placeholder="Search by name, director, actor, year, language, country…"
          aria-label="Search movies"
          prefix={<SearchOutlined />}
          value={filters.search}
          onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          allowClear
          onClear={() => setFilters({ ...filters, search: '' })}
          style={{ maxWidth: 360, flex: '1 1 240px' }}
        />
        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          {/* Accent text colour: 3:1+ against the toolbar on both themes (`themeTokens.test.ts`). */}
          <Badge dot={filtersActive} offset={[-6, 6]} color={THEME[isDark ? 'dark' : 'light'].accentText}>
            {/* The badge dot is colour-only — say it in the accessible name too. */}
            <Button ref={filtersButtonRef} icon={<FilterOutlined />} onClick={() => setFiltersOpen(true)} aria-label={filtersActive ? 'Filters, active' : 'Filters'}>
              Filters
            </Button>
          </Badge>
          {selected.length > 0 && (
            <>
              <Button icon={<SyncOutlined />} loading={bulkBusy === 'refresh'} disabled={bulkBusy === 'delete'} onClick={() => void handleBulkRefresh()}>
                Refresh from TMDB ({selected.length})
              </Button>
              <Popconfirm
                title={`Delete ${selected.length} ${selected.length === 1 ? 'movie' : 'movies'}?`}
                description="Removes them from the catalogue file. The catalogue file before the delete is kept in .backups/ beside it."
                okText="Delete"
                okType="danger"
                onConfirm={() => void handleBulkDelete()}
              >
                <Button danger icon={<DeleteOutlined />} loading={bulkBusy === 'delete'} disabled={bulkBusy === 'refresh'}>
                  Delete ({selected.length})
                </Button>
              </Popconfirm>
            </>
          )}
          <Segmented
            value={view}
            onChange={(val) => {
              setView(val as View);
              writePref(PREF_KEYS.moviesView, val as View);
              // The grid has no checkboxes, so a selection there would be invisible.
              setSelectedIds([]);
            }}
            options={[
              { label: 'Table', value: 'table' },
              { label: 'Grid', value: 'grid' },
            ]}
          />
          {/* The hint is on the button itself (tooltip on hover/focus) and in its accessible
              description, so keyboard and screen-reader users get it too. */}
          <Tooltip title={EXPORT_HINT}>
            <Button
              icon={<DownloadOutlined />}
              disabled={filteredMovies.length === 0}
              aria-describedby="export-csv-hint"
              onClick={() => {
                const rows = sortedMovies;
                // Sorting alone isn't filtering: without a search/filter the rows are the full set.
                // Use the debounced search, like the rows, so the name can't run ahead of them.
                exportMoviesToCsv(rows, `${resultsFiltered ? 'movies-filtered' : 'movies'}-${rows.length}.csv`);
              }}
            >
              Export CSV
            </Button>
          </Tooltip>
          <span id="export-csv-hint" className="visually-hidden">{EXPORT_HINT}</span>
          {/* Charts exactly this list (`stats-scope-in-address`): the applied filters with the debounced
              search, as a snapshot. A push, so Back returns here. */}
          {resultsFiltered && (
            <Button
              icon={<BarChartOutlined />}
              onClick={() => navigate({ pathname: '/stats', search: `?${statsSearch('overview', appliedFilters)}` })}
            >
              Stats for these {formatMovieCount(filteredMovies.length)}
            </Button>
          )}
          <Tooltip title={CATALOGUE_FILE_HINT}>
            <Button icon={<SaveOutlined />} href="/api/catalogue/file" download aria-describedby="catalogue-file-hint">
              Download catalogue file
            </Button>
          </Tooltip>
          <span id="catalogue-file-hint" className="visually-hidden">{CATALOGUE_FILE_HINT}</span>
          <Button icon={<PlusOutlined />} onClick={() => setAddMovieOpen(true)}>
            Add Movie
          </Button>
        </div>
      </div>

      {notFoundId && (
        <Alert
          type="warning"
          title="Movie not found"
          description="The movie in this link isn't in the catalogue (it may have been deleted)."
          showIcon
          closable={{ onClose: () => setNotFoundId(null) }}
          style={{ marginBottom: 16 }}
        />
      )}

      {bulkResult && (
        <Alert
          type={bulkResult.type}
          title={bulkResult.message}
          showIcon
          closable={{ onClose: () => setBulkResult(null) }}
          style={{ marginBottom: 16 }}
        />
      )}

      {/* With no chip left, keyboard focus goes to the Filters button rather than the page body. */}
      <ActiveFilters filters={filters} onChange={setFilters} onClearAll={() => setFilters(DEFAULT_FILTERS)} focusWhenEmpty={() => filtersButtonRef.current?.focus()} />

      {/* Stays mounted, so screen readers announce each new count (polite, after the search applies). */}
      <div role="status" style={{ color: 'var(--text-secondary)', fontSize: 13, marginBottom: 12 }}>
        {countLabel}
      </div>

      <FiltersDrawer
        movies={movies}
        filters={filters}
        searchTerm={searchTerm}
        resultCount={filteredMovies.length}
        onChange={setFilters}
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
      />

      {view === 'table' ? (
        <MovieTable
          movies={sortedMovies}
          onRowClick={handleOpenMovie}
          movieHref={movieHref}
          filtersKey={filtersKey}
          selectedIds={selected}
          onSelectionChange={setSelectedIds}
          sort={sort}
          onSortChange={setSort}
        />
      ) : (
        <MovieCardGrid
          movies={sortedMovies}
          onRowClick={handleOpenMovie}
          movieHref={movieHref}
          filtersKey={filtersKey}
          sort={sort}
          onSortChange={setSort}
        />
      )}

      <MovieDrawer movie={openMovie} onClose={handleCloseMovie} browse={browse} />

      <AddMovieModal open={addMovieOpen} onClose={() => setAddMovieOpen(false)} onViewMovie={openMovieById} />
      </LoadingError>
    </div>
  );
};

export default Movies;
