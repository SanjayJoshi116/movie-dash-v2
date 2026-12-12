import React, { useMemo, useState } from 'react';
import { Table, Empty, Grid } from 'antd';
import type { ColumnsType } from 'antd/es/table/interface';
import type { Movie } from '../types/movie';
import { getLanguageName } from '../utils/languages';
import { formatDateDDMMYYYY } from '../utils/formatDate';
import { MOVIE_SORTS, isSortField, type SortField, type SortState } from '../utils/movieSorts';
import { PREF_KEYS } from '../utils/preferences';
import { usePageSizePref } from '../hooks/usePageSizePref';
import { handleNameLinkClick } from '../utils/nameLink';
import { rowKey, selectionAfterChange, selectionKeys } from '../utils/rowKeys';

interface MovieTableProps {
  movies: Movie[];
  onRowClick: (movie: Movie) => void;
  /** Changes whenever search/filters change — resets to page 1 (a data refresh alone doesn't). */
  filtersKey?: string;
  /** Checked rows' `Movie ID`s (bulk refresh/delete). The checkbox column shows only with onSelectionChange. */
  selectedIds?: readonly string[];
  onSelectionChange?: (ids: string[]) => void;
  /** The page's shared sort (`movies-sort-model`); `movies` arrive already in its order. */
  sort: SortState | null;
  onSortChange: (sort: SortState | null) => void;
  /** The address that opens a movie (`?movie=<id>`): its name links there, for opening in a new tab. */
  movieHref: (movie: Movie) => string;
}

/** A column the shared sort orders: `key` is the sort field; antd only shows the arrows (`sorter: true`). */
const sortable = (field: SortField) => ({
  key: field,
  sorter: true,
  ...(MOVIE_SORTS[field].hiddenBelow ? { responsive: [MOVIE_SORTS[field].hiddenBelow] } : {}),
});

const columns: ColumnsType<Movie> = [
  {
    title: 'ID',
    dataIndex: 'Movie ID',
    ...sortable('id'),
    width: 80,
  },
  {
    title: 'Name',
    dataIndex: 'Name',
    ...sortable('name'),
    width: 200,
    // The name cell's link is rendered in the component (it needs `movieHref`).
  },
  {
    title: 'Language',
    dataIndex: 'Language',
    ...sortable('language'),
    width: 110,
    render: (code: string) => getLanguageName(code),
  },
  {
    title: 'Runtime (mins)',
    dataIndex: 'Runtime',
    ...sortable('runtime'),
    width: 120,
  },
  {
    title: 'Year',
    dataIndex: 'Release Year',
    ...sortable('year'),
    width: 80,
  },
  {
    title: 'Genres',
    dataIndex: 'Genres',
    ...sortable('genres'),
    width: 150,
  },
  {
    title: 'Director',
    dataIndex: 'Director',
    ...sortable('director'),
    width: 150,
  },
  {
    title: 'Actors/Actresses',
    dataIndex: 'Actors/Actresses',
    ...sortable('actors'),
    width: 180,
  },
  {
    title: 'Production Company',
    dataIndex: 'Production Company',
    ...sortable('company'),
    width: 180,
  },
  {
    title: 'Country',
    dataIndex: 'Production Country',
    ...sortable('country'),
    width: 100,
  },
  {
    title: 'Vote Avg',
    dataIndex: 'Vote Average',
    ...sortable('vote'),
    width: 90,
  },
  {
    title: 'Release Date',
    dataIndex: 'Release Date',
    ...sortable('released'),
    width: 120,
    render: (date: string) => formatDateDDMMYYYY(date),
  },
];

const PAGE_SIZE_OPTIONS = ['5', '10', '20', '50'] as const;

const MovieTable: React.FC<MovieTableProps> = ({ movies, onRowClick, filtersKey, selectedIds, onSelectionChange, sort, onSortChange, movieHref }) => {
  const screens = Grid.useBreakpoint();
  const tickedKeys = useMemo(() => selectionKeys(selectedIds ?? [], movies), [selectedIds, movies]);
  // Pagination is controlled (not Ant-internal) so it survives a catalogue refresh and can reset on a
  // filter change. The sort is the page's (shared with the grid); antd only draws the arrows.
  const [page, setPage] = useState(1);
  // The last page size chosen in this browser (`PREF_KEYS.tablePageSize`), else 10.
  const [pageSize, setPageSize] = usePageSizePref(PREF_KEYS.tablePageSize, PAGE_SIZE_OPTIONS, 10);

  const [prevFiltersKey, setPrevFiltersKey] = useState(filtersKey);
  if (filtersKey !== prevFiltersKey) {
    setPrevFiltersKey(filtersKey);
    setPage(1);
  }

  const controlledColumns = useMemo<ColumnsType<Movie>>(
    () => columns.map((col) => ({
      ...col,
      sortOrder: sort && col.key === sort.field ? (sort.dir === 'asc' ? 'ascend' : 'descend') : null,
      // The keyboard/screen-reader entry point for a row: a link to the movie's address. A plain click
      // (or Enter) bubbles to the row's onClick, which opens the drawer; a modifier/middle click opens a
      // new tab. No row role or tab stop, so rows keep their table semantics.
      ...(col.key === 'name'
        ? {
            render: (name: string, record: Movie) => (
              <a
                className="movie-name-button"
                href={movieHref(record)}
                aria-label={`View details for ${record.Name}`}
                onClick={handleNameLinkClick}
              >
                {name}
              </a>
            ),
          }
        : {}),
    })),
    [sort, movieHref]
  );

  const pageCount = Math.max(1, Math.ceil(movies.length / pageSize));
  const safePage = Math.min(page, pageCount);

  return (
    <div>
      <Table<Movie>
        dataSource={movies}
        columns={controlledColumns}
        onChange={(pagination, _filters, sorter) => {
          // One handler for both: Ant resets to page 1 itself when the sort changes.
          const s = Array.isArray(sorter) ? sorter[0] : sorter;
          const field = s?.order && typeof s.columnKey === 'string' && isSortField(s.columnKey) ? s.columnKey : null;
          const next = field ? { field, dir: s?.order === 'ascend' ? 'asc' as const : 'desc' as const } : null;
          if (next?.field !== sort?.field || next?.dir !== sort?.dir) onSortChange(next);
          setPage(pagination.current ?? 1);
          setPageSize(pagination.pageSize ?? pageSize);
        }}
        // Unique even when the catalogue repeats an id (B310).
        rowKey={rowKey}
        rowSelection={onSelectionChange && {
          // Rows repeating an id tick and untick together: the selection holds ids, and bulk actions act
          // on every row with the id, so the table shows exactly what they will change.
          selectedRowKeys: tickedKeys,
          onChange: (keys) => onSelectionChange(selectionAfterChange(selectedIds ?? [], movies, keys.map(String))),
          // Named per movie: antd's default is the same "Select" on every row. antd stops the
          // checkbox click from reaching the row, so ticking doesn't open the drawer.
          getCheckboxProps: (record) => ({ 'aria-label': `Select ${record.Name}` }),
        }}
        onRow={(record) => ({
          onClick: () => onRowClick(record),
          style: { cursor: 'pointer' },
        })}
        pagination={
          screens.sm
            ? {
                current: safePage,
                pageSize,
                showSizeChanger: true,
                pageSizeOptions: [...PAGE_SIZE_OPTIONS],
                showTotal: (total, range) => `${range[0]}–${range[1]} of ${total} movies`,
              }
            : { current: safePage, pageSize, simple: true }
        }
        scroll={{ x: 'max-content' }}
        sticky
        size="small"
        rowClassName={(_, index) =>
          index % 2 === 0 ? 'movie-row-even' : 'movie-row-odd'
        }
        locale={{
          emptyText: (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description="No movies match your filters"
            />
          ),
        }}
      />
    </div>
  );
};

export default MovieTable;
