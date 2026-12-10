import React, { useState, useMemo, useEffect } from 'react';
import { Row, Col, Card, Tag, Empty, Pagination, Grid, Select } from 'antd';
import { ClockCircleOutlined } from '@ant-design/icons';
import type { Movie } from '../types/movie';
import { getLanguageName } from '../utils/languages';
import { getCardStyle } from '../utils/chartTheme';
import { POSTER_FALLBACK, showPosterFallback } from '../utils/poster';
import { posterSrc } from '../utils/posterSize';
import { voteColor } from '../utils/vote';
import { useTheme } from '../contexts/ThemeContext';
import { splitNames } from '../utils/statsHelpers';
import { movieNumbers, compareByNumber } from '../utils/movieNumbers';
import { PREF_KEYS } from '../utils/preferences';
import { usePageSizePref } from '../hooks/usePageSizePref';

interface MovieCardGridProps {
  movies: Movie[];
  onRowClick: (movie: Movie) => void;
  /** Changes whenever search/filters change — resets to page 1 (a data refresh alone doesn't). */
  filtersKey?: string;
  /** Receives the rows in the order currently shown (for Export CSV). */
  onDisplayedChange?: (rows: Movie[]) => void;
}

type SortKey = 'default' | 'name-asc' | 'name-desc' | 'year-desc' | 'year-asc' | 'vote-desc' | 'vote-asc' | 'runtime-desc' | 'runtime-asc';

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'default', label: 'Default order' },
  { value: 'name-asc', label: 'Name (A–Z)' },
  { value: 'name-desc', label: 'Name (Z–A)' },
  { value: 'year-desc', label: 'Year (Newest)' },
  { value: 'year-asc', label: 'Year (Oldest)' },
  { value: 'vote-desc', label: 'Rating (High–Low)' },
  { value: 'vote-asc', label: 'Rating (Low–High)' },
  { value: 'runtime-desc', label: 'Runtime (Long–Short)' },
  { value: 'runtime-asc', label: 'Runtime (Short–Long)' },
];

const byNumber = (field: 'year' | 'vote' | 'runtime', dir: 1 | -1) => {
  const compare = compareByNumber(field);
  return (a: Movie, b: Movie) => dir * compare(a, b);
};

const sortMovies = (movies: Movie[], sortKey: SortKey): Movie[] => {
  if (sortKey === 'default') return movies;
  const sorted = [...movies];
  switch (sortKey) {
    case 'name-asc': return sorted.sort((a, b) => a.Name.localeCompare(b.Name));
    case 'name-desc': return sorted.sort((a, b) => b.Name.localeCompare(a.Name));
    case 'year-desc': return sorted.sort(byNumber('year', -1));
    case 'year-asc': return sorted.sort(byNumber('year', 1));
    case 'vote-desc': return sorted.sort(byNumber('vote', -1));
    case 'vote-asc': return sorted.sort(byNumber('vote', 1));
    case 'runtime-desc': return sorted.sort(byNumber('runtime', -1));
    case 'runtime-asc': return sorted.sort(byNumber('runtime', 1));
    default: return sorted;
  }
};

/**
 * Roughly how wide a card's cover renders at the widest point of each breakpoint, given the Col
 * spans below (xs 1, sm 2, md 3, lg 4, xl 6 per row) and the sidebar beside the content. Only picks
 * the poster size, so rounding up is fine: the next TMDB size up is still far below w500.
 */
function cardWidth(screens: Partial<Record<'sm' | 'md' | 'lg' | 'xl', boolean>>): number {
  if (screens.xl) return 280;
  if (screens.lg) return 240;
  if (screens.md) return 300;
  if (screens.sm) return 320;
  return 540;
}

const PAGE_SIZE_OPTIONS = ['12', '24', '48', '96'] as const;

const MovieCardGrid: React.FC<MovieCardGridProps> = ({ movies, onRowClick, filtersKey, onDisplayedChange }) => {
  const { isDark } = useTheme();
  const screens = Grid.useBreakpoint();
  const [page, setPage] = useState(1);
  // The last page size chosen in this browser (`PREF_KEYS.gridPageSize`), else 12.
  const [pageSize, setPageSize] = usePageSizePref(PREF_KEYS.gridPageSize, PAGE_SIZE_OPTIONS, 12);
  const [sortKey, setSortKey] = useState<SortKey>('default');

  const [prevFiltersKey, setPrevFiltersKey] = useState(filtersKey);
  if (filtersKey !== prevFiltersKey) {
    setPrevFiltersKey(filtersKey);
    setPage(1);
  }

  const sortedMovies = useMemo(() => sortMovies(movies, sortKey), [movies, sortKey]);

  useEffect(() => {
    onDisplayedChange?.(sortedMovies);
  }, [sortedMovies, onDisplayedChange]);

  if (movies.length === 0) {
    return (
      <div style={{ padding: '48px 0' }}>
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No movies match your filters" />
      </div>
    );
  }

  const totalPages = Math.max(1, Math.ceil(sortedMovies.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageMovies = sortedMovies.slice((safePage - 1) * pageSize, safePage * pageSize);
  const coverWidth = cardWidth(screens);

  return (
    <>
    <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
      <Select<SortKey>
        value={sortKey}
        onChange={(val) => { setSortKey(val); setPage(1); }}
        options={SORT_OPTIONS}
        style={{ width: 200 }}
        aria-label="Sort"
      />
    </div>
    <Row gutter={[16, 16]}>
      {pageMovies.map((movie) => {
        const genres = splitNames(movie.Genres).slice(0, 3);
        const { vote, runtime } = movieNumbers(movie);
        const yearLanguage = [movie['Release Year'].trim(), getLanguageName(movie.Language)].filter(Boolean).join(' · ');
        // The name button's description: every visible detail except the name (already its label).
        const detailsId = `movie-card-${movie['Movie ID']}-details`;
        const describedBy = [
          vote !== null && `${detailsId}-vote`,
          yearLanguage && `${detailsId}-year`,
          movie.Director && `${detailsId}-director`,
          genres.length > 0 && `${detailsId}-genres`,
          runtime !== null && `${detailsId}-runtime`,
        ].filter(Boolean).join(' ') || undefined;
        return (
          <Col key={movie['Movie ID']} xs={24} sm={12} md={8} lg={6} xl={4}>
            <Card
              className="lift-on-hover"
              hoverable
              // The whole card opens the drawer for a mouse/tap; keyboard and screen-reader users get
              // the name button below, whose click bubbles here (like MovieTable's name cell). Not a
              // role="button" card: its name couldn't contain all of its visible text (axe
              // label-content-name-mismatch, B229).
              onClick={() => onRowClick(movie)}
              style={{ ...getCardStyle(isDark), height: '100%', cursor: 'pointer' }}
              styles={{ body: { padding: 12, display: 'flex', flexDirection: 'column' } }}
              cover={
                <img
                  {...posterSrc(movie['Poster URL'] || POSTER_FALLBACK, coverWidth)}
                  alt={`${movie.Name} poster`}
                  loading="lazy"
                  onError={showPosterFallback}
                  style={{ width: '100%', height: 260, objectFit: 'cover', display: 'block' }}
                />
              }
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 6 }}>
                  <button
                    type="button"
                    className="movie-name-button"
                    aria-label={`View details for ${movie.Name}`}
                    aria-describedby={describedBy}
                    style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: 14, lineHeight: 1.3 }}
                  >
                    {movie.Name}
                  </button>
                  {vote !== null && (
                    <Tag id={`${detailsId}-vote`} color={voteColor(vote)} style={{ flexShrink: 0, margin: 0 }}>
                      ⭐ {vote.toFixed(1)}
                    </Tag>
                  )}
                </div>

                {yearLanguage && (
                  <span id={`${detailsId}-year`} style={{ color: 'var(--text-secondary)', fontSize: 12 }}>
                    {yearLanguage}
                  </span>
                )}

                {movie.Director && (
                  <span id={`${detailsId}-director`} style={{ color: 'var(--text-secondary)', fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    Dir. {movie.Director}
                  </span>
                )}

                {genres.length > 0 && (
                  <div id={`${detailsId}-genres`} style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                    {genres.map((g) => (
                      <Tag key={g} color="purple" style={{ margin: 0 }}>{g}</Tag>
                    ))}
                  </div>
                )}

                {runtime !== null && (
                  <span id={`${detailsId}-runtime`} style={{ color: 'var(--text-muted)', fontSize: 11, marginTop: 'auto' }}>
                    <ClockCircleOutlined aria-hidden="true" style={{ marginRight: 4 }} />
                    {movie.Runtime} mins
                  </span>
                )}
              </div>
            </Card>
          </Col>
        );
      })}
    </Row>
    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 24 }}>
      <Pagination
        current={safePage}
        pageSize={pageSize}
        total={movies.length}
        showSizeChanger={screens.sm}
        pageSizeOptions={[...PAGE_SIZE_OPTIONS]}
        showTotal={screens.sm ? (total, range) => `${range[0]}–${range[1]} of ${total} movies` : undefined}
        simple={!screens.sm}
        onChange={(p, ps) => {
          setPage(p);
          setPageSize(ps);
        }}
      />
    </div>
    </>
  );
};

export default MovieCardGrid;
