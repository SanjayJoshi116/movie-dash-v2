import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { Button, Segmented, Input, Badge, Typography, Grid, Tooltip, Popconfirm, Alert } from 'antd';
import axios from 'axios';
import { useLocation, useNavigate } from 'react-router';
import { DownloadOutlined, SearchOutlined, FilterOutlined, PlusOutlined, SaveOutlined, SyncOutlined, DeleteOutlined } from '@ant-design/icons';
import { useMovies } from '../hooks/useMovies';
import { useDebounce } from '../hooks/useDebounce';
import { usePersistedFilters, filtersFromAddress } from '../hooks/usePersistedFilters';
import { canonicalSearch, filtersToSearch } from '../utils/filterUrl';
import FiltersDrawer from '../components/FiltersDrawer';
import ActiveFilters from '../components/ActiveFilters';
import MovieTable from '../components/MovieTable';
import MovieCardGrid from '../components/MovieCardGrid';
import MovieDrawer from '../components/MovieDrawer';
import AddMovieModal from '../components/AddMovieModal';
import LoadingError from '../components/LoadingError';
import { splitNames } from '../utils/statsHelpers';
import { movieNumbers } from '../utils/movieNumbers';
import { isFiltersActive } from '../utils/filterChips';
import { exportMoviesToCsv } from '../utils/exportCsv';
import { matchesSearch } from '../utils/search';
import { computeFilterSpans, clampFiltersToSpans } from '../utils/filterSpans';
import { DEFAULT_FILTERS, type Movie } from '../types/movie';
import PageTitle from '../components/PageTitle';
import { serverErrorMessage } from '../utils/httpError';

const { Text } = Typography;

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

type RefreshStatus = 'refreshed' | 'not_found' | 'failed';
interface BulkResult { type: 'success' | 'warning' | 'error'; message: string }

const CATALOGUE_FILE_HINT = 'Downloads src/movies.csv exactly as stored, every row and column — a full backup copy.';

const Movies: React.FC = () => {
  const { movies, loading, error, refetch } = useMovies();
  const screens = Grid.useBreakpoint();
  const location = useLocation();
  const navigate = useNavigate();
  // The filters the address carries (a drill-down, a bookmark, a reload) are the page's initial
  // filters, so the filters saved earlier in the session never render first; the clamp below then
  // applies to them too. Without filter parameters the session's saved filters are restored.
  const [initialAddressFilters] = useState(() => filtersFromAddress(location.search, DEFAULT_FILTERS));
  const [filters, setFilters] = usePersistedFilters(DEFAULT_FILTERS, initialAddressFilters);
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const [view, setView] = useState<'table' | 'grid'>('table');
  const [viewDefaulted, setViewDefaulted] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [addMovieOpen, setAddMovieOpen] = useState(false);
  // Table rows ticked for a bulk action; the per-movie outcome of the last one.
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkBusy, setBulkBusy] = useState<'refresh' | 'delete' | null>(null);
  const [bulkResult, setBulkResult] = useState<BulkResult | null>(null);
  // Rows in the order the active view shows them (it reports them) — what Export CSV writes.
  const displayedRef = useRef<Movie[]>([]);
  const handleDisplayedChange = useCallback((rows: Movie[]) => { displayedRef.current = rows; }, []);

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
  const filtersActive = isFiltersActive(filters);

  // The address always shows the filters (`filters-in-url`), with the debounced search, so it can be
  // bookmarked or reloaded. Address → state: an address this page didn't write (Back/Forward between
  // two Movies entries, a link to /movies?… while here) applies its filters; a bare /movies keeps them.
  const filtersSearch = filtersToSearch(filters, searchTerm);
  const [prevAddress, setPrevAddress] = useState(location.search);
  if (location.search !== prevAddress) {
    setPrevAddress(location.search);
    const fromAddress = canonicalSearch(location.search) !== filtersSearch ? filtersFromAddress(location.search, DEFAULT_FILTERS) : null;
    if (fromAddress) {
      setAddressSearch(fromAddress.search);
      setFilters(movies.length > 0 ? clampFiltersToSpans(fromAddress, computeFilterSpans(movies)) : fromAddress);
    }
  }
  // State → address: replace, so filter edits add no history entries (syncing the URL is
  // external-system work, hence an effect — like Stats' ?tab=).
  useEffect(() => {
    if (canonicalSearch(location.search) === filtersSearch) return;
    // The '?' is ours to add: React Router keeps an object's `search` as given (a bare one broke the URL).
    navigate({ search: filtersSearch ? `?${filtersSearch}` : '' }, { replace: true });
  }, [filtersSearch, location.search, navigate]);

  // A new search/filter clears the selection: ticked rows could otherwise be acted on unseen.
  const [prevFiltersKey, setPrevFiltersKey] = useState(filtersKey);
  if (filtersKey !== prevFiltersKey) {
    setPrevFiltersKey(filtersKey);
    if (selectedIds.length > 0) setSelectedIds([]);
  }
  const namesById = useMemo(() => new Map(movies.map((m) => [m['Movie ID'], m.Name])), [movies]);
  // Rows removed meanwhile (another tab, the drawer) drop out of the selection.
  const selected = useMemo(() => selectedIds.filter((id) => namesById.has(id)), [selectedIds, namesById]);
  const nameList = (ids: string[]) => ids.map((id) => namesById.get(id) ?? id).join(', ');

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
      for (const ids of chunks(selected, REFRESH_CHUNK)) {
        const res = await axios.post<{ results: { id: string; status: RefreshStatus }[] }>('/api/movies/refresh', { ids });
        for (const r of res.data.results) byStatus[r.status].push(r.id);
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
      for (const ids of chunks(selected, DELETE_CHUNK)) {
        const res = await axios.post<{ deleted: string[]; missing: string[] }>('/api/movies/bulk-delete', { ids });
        deleted.push(...res.data.deleted);
      }
    } catch (err) {
      const done = deleted.length ? ` ${deleted.length} deleted before it stopped.` : '';
      finishBulk({ type: 'error', message: `${serverErrorMessage(err) ?? 'Delete failed'}.${done}` });
      return;
    }
    // A missing id was already gone (another tab): same end state, not worth a warning.
    finishBulk({ type: 'success', message: `Deleted ${selected.length} ${selected.length === 1 ? 'movie' : 'movies'}.` });
  };

  const filteredMovies = useMemo<Movie[]>(() => {
    return movies.filter((movie) => {
      // Text search
      if (searchTerm && !matchesSearch(movie, searchTerm)) return false;

      // Language filter
      if (filters.languages.length > 0 && !filters.languages.includes(movie.Language)) {
        return false;
      }

      // Genre filter
      if (filters.genres.length > 0) {
        const movieGenres = splitNames(movie.Genres);
        const hasMatch = filters.genres.some(selected => movieGenres.includes(selected));
        if (!hasMatch) return false;
      }

      // Director filter
      if (filters.directors.length > 0 && !filters.directors.includes(movie.Director)) {
        return false;
      }

      // Range filters: an unknown value (null — no year, unrated vote 0, runtime/revenue ≤ 0)
      // never matches an active range.
      const { year, vote, runtime, revenue } = movieNumbers(movie);

      // Year range filter
      if (filters.yearRange !== null) {
        if (year === null || year < filters.yearRange[0] || year > filters.yearRange[1]) {
          return false;
        }
      }

      // Vote range filter — 0 means unrated (charts skip it too), so it never matches a range
      if (filters.voteRange !== null) {
        if (vote === null || vote < filters.voteRange[0] || vote > filters.voteRange[1]) {
          return false;
        }
      }

      // Runtime range filter — 0/blank means unknown (TMDB stores a missing runtime as 0), so like
      // an unrated vote it never matches a range
      if (filters.runtimeRange !== null) {
        if (runtime === null || runtime < filters.runtimeRange[0] || runtime > filters.runtimeRange[1]) {
          return false;
        }
      }

      // Revenue range filter — 0/blank means unknown (most of the dataset), so like a missing
      // runtime it's excluded while the filter is active rather than passing a range from $0
      if (filters.revenueRange !== null) {
        if (revenue === null || revenue < filters.revenueRange[0] || revenue > filters.revenueRange[1]) {
          return false;
        }
      }

      return true;
    });
  }, [
    searchTerm,
    filters.languages,
    filters.genres,
    filters.directors,
    filters.yearRange,
    filters.voteRange,
    filters.runtimeRange,
    filters.revenueRange,
    movies,
  ]);

  return (
    <div style={{ padding: 24 }}>
      <PageTitle emoji="🎬" title="Movies" />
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
          <Badge dot={filtersActive} offset={[-6, 6]} color="#38bdf8">
            {/* The badge dot is colour-only — say it in the accessible name too. */}
            <Button icon={<FilterOutlined />} onClick={() => setFiltersOpen(true)} aria-label={filtersActive ? 'Filters, active' : 'Filters'}>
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
                description="Removes them from src/movies.csv. The file before the delete is kept in src/.backups/."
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
              setView(val as 'table' | 'grid');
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
                const rows = displayedRef.current;
                // Sorting alone isn't filtering: without a search/filter the rows are the full set.
                // Use the debounced search, like the rows, so the name can't run ahead of them.
                const filtered = isFiltersActive({ ...filters, search: searchTerm });
                exportMoviesToCsv(rows, `${filtered ? 'movies-filtered' : 'movies'}-${rows.length}.csv`);
              }}
            >
              Export CSV
            </Button>
          </Tooltip>
          <span id="export-csv-hint" className="visually-hidden">{EXPORT_HINT}</span>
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

      {bulkResult && (
        <Alert
          type={bulkResult.type}
          title={bulkResult.message}
          showIcon
          closable={{ onClose: () => setBulkResult(null) }}
          style={{ marginBottom: 16 }}
        />
      )}

      <ActiveFilters filters={filters} onChange={setFilters} onClearAll={() => setFilters(DEFAULT_FILTERS)} />

      <FiltersDrawer
        movies={movies}
        filters={filters}
        onChange={setFilters}
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
      />

      {view === 'table' ? (
        <MovieTable
          movies={filteredMovies}
          onRowClick={setSelectedMovie}
          filtersKey={filtersKey}
          onDisplayedChange={handleDisplayedChange}
          selectedIds={selected}
          onSelectionChange={setSelectedIds}
        />
      ) : (
        <MovieCardGrid movies={filteredMovies} onRowClick={setSelectedMovie} filtersKey={filtersKey} onDisplayedChange={handleDisplayedChange} />
      )}

      <MovieDrawer movie={selectedMovie} onClose={() => setSelectedMovie(null)} />

      <AddMovieModal open={addMovieOpen} onClose={() => setAddMovieOpen(false)} />
      </LoadingError>
    </div>
  );
};

export default Movies;
