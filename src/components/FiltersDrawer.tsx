import React, { useMemo, useState } from 'react';
import { Drawer, Select, Button, Typography, Grid, Segmented } from 'antd';
import type { Movie, FilterState, ListFilterKey } from '../types/movie';
import type { RangeFilterKey } from '../utils/filterFacets';
import { formatRevenue } from '../utils/statsHelpers';
import { clampRange, computeFilterSpans, logScale, niceStep } from '../utils/filterSpans';
import { LIST_FACETS, facetValues, isMatchAll, withListValues, withMatchAll, type ListFacet } from '../utils/filterFacets';
import { countFacetOptions } from '../utils/filterMovies';
import { displayFacetValue, formatMovieCount } from '../utils/filterChips';
import RangeSlider from './RangeSlider';
import { useTheme } from '../contexts/ThemeContext';

const { Text } = Typography;

interface FiltersDrawerProps {
  movies: Movie[];
  filters: FilterState;
  /** The search the list currently applies (debounced, trimmed): option counts include it. */
  searchTerm: string;
  /** How many movies the list shows now: the Done button names it (the drawer covers the list). */
  resultCount: number;
  onChange: (filters: FilterState) => void;
  open: boolean;
  onClose: () => void;
}

const SectionLabel: React.FC<{ children: React.ReactNode; first?: boolean }> = ({ children, first }) => (
  <Text
    style={{
      display: 'block',
      color: 'var(--text-secondary)',
      fontSize: 12,
      fontWeight: 700,
      letterSpacing: 0.6,
      textTransform: 'uppercase',
      marginTop: first ? 0 : 28,
      marginBottom: 14,
    }}
  >
    {children}
  </Text>
);

const FieldLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div style={{ color: 'var(--text-secondary)', fontSize: 12, marginBottom: 6 }}>{children}</div>
);

const CATEGORY_FACETS = LIST_FACETS.filter((f) => f.section !== 'quality');
const QUALITY_FACETS = LIST_FACETS.filter((f) => f.section === 'quality');
const collator = new Intl.Collator();
const NO_OPTIONS = {} as Record<ListFilterKey, FacetOption[]>;

interface FacetOption {
  label: string;
  value: string;
  /** Movies with this value, given the other filters and the search; undefined while the drawer is closed. */
  count?: number;
  disabled: boolean;
}

const FiltersDrawer: React.FC<FiltersDrawerProps> = ({ movies, filters, searchTerm, resultCount, onChange, open, onClose }) => {
  const { isDark } = useTheme();
  const screens = Grid.useBreakpoint();

  // The option lists are only built once the drawer has been opened (antd renders nothing before).
  // `everOpened` (not `opened`) gates the build: the render that calls setOpened still sees the old
  // `opened`, and `counts` below is already built in it.
  const [opened, setOpened] = useState(open);
  if (open && !opened) setOpened(true);
  const everOpened = open || opened;

  // Every option of each list filter with its display name, in display order (fixed sets keep theirs).
  const baseOptions = useMemo(() => {
    if (!everOpened) return NO_OPTIONS;
    const out = {} as Record<ListFilterKey, FacetOption[]>;
    for (const facet of LIST_FACETS) {
      if (facet.options) {
        out[facet.key] = facet.options.map((o) => ({ ...o, disabled: false }));
        continue;
      }
      const values = new Set<string>();
      movies.forEach((m) => facetValues(m, facet).forEach((v) => values.add(v)));
      out[facet.key] = [...values]
        .map((value) => ({ label: displayFacetValue(facet, value), value, disabled: false }))
        .sort((x, y) => collator.compare(x.label, y.label));
    }
    return out;
  }, [everOpened, movies]);

  // What each option would list (`countFacetOptions`); only while open.
  const counts = useMemo(() => (open ? countFacetOptions(movies, filters, searchTerm) : null), [open, movies, filters, searchTerm]);

  // Closed, the plain lists (same arrays, so typing in the search doesn't rebuild them).
  const options = useMemo(() => {
    if (!counts) return baseOptions;
    const out = {} as Record<ListFilterKey, FacetOption[]>;
    for (const facet of LIST_FACETS) {
      const tally = counts[facet.key];
      const selected = new Set(filters[facet.key]);
      out[facet.key] = baseOptions[facet.key].map((o) => {
        const count = tally.get(o.value) ?? 0;
        // A dead option can't be picked, but a selected one stays removable.
        return { ...o, count, disabled: count === 0 && !selected.has(o.value) };
      });
    }
    return out;
  }, [baseOptions, counts, filters]);

  const renderFacet = (facet: ListFacet, last: boolean) => {
    const label = facet.fieldLabel ?? facet.label;
    return (
      <React.Fragment key={facet.key}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <FieldLabel>{label}</FieldLabel>
          {facet.multi && (
            <Segmented
              size="small"
              aria-label={`${label} match`}
              // Only a selection has a mode: with none the toggle reads "Any" and can't change.
              value={isMatchAll(filters, facet) ? 'all' : 'any'}
              disabled={filters[facet.key].length === 0}
              onChange={(v) => onChange(withMatchAll(filters, facet.key, v === 'all'))}
              options={[{ label: 'Any', value: 'any' }, { label: 'All', value: 'all' }]}
              style={{ marginBottom: 6 }}
            />
          )}
        </div>
        <Select<string[], FacetOption>
          mode="multiple"
          placeholder={facet.placeholder ?? `Any ${label.toLowerCase()}`}
          aria-label={label}
          options={options[facet.key]}
          // Search the shown names ("Tamil"), not the stored values (B177).
          optionFilterProp="label"
          optionRender={(option) => (
            <span>
              {option.label}
              {option.data.count !== undefined && (
                <span style={{ color: 'var(--text-secondary)', marginInlineStart: 6 }}>({option.data.count})</span>
              )}
            </span>
          )}
          value={filters[facet.key]}
          onChange={(val) => onChange(withListValues(filters, facet.key, val))}
          style={{ width: '100%', marginBottom: last ? 0 : 16 }}
          maxTagCount="responsive"
          allowClear
        />
      </React.Fragment>
    );
  };

  // Shared with Movies.tsx's restored-range clamping, so both use the same bounds.
  const { yearMin, yearMax, runtimeMin, runtimeMax, revenueMin, revenueMax } = useMemo(() => computeFilterSpans(movies), [movies]);
  // Revenue is skewed (most films far below the top earners): spread it by order of magnitude, or
  // keep the linear track when the span is under ten times $1M.
  const revenueScale = useMemo(() => logScale(revenueMin, revenueMax), [revenueMin, revenueMax]);

  // Committing the whole span clears the filter (`clampRange`).
  const commitRange = (key: RangeFilterKey, min: number, max: number) => (range: [number, number]) =>
    onChange({ ...filters, [key]: clampRange(range, min, max) });

  const headerBg = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.85)';
  const bodyBg = isDark ? 'rgba(13,13,26,0.85)' : 'rgba(245,247,255,0.92)';

  return (
    <Drawer
      title={<span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>Filters</span>}
      placement="right"
      size={screens.sm ? 400 : '100%'}
      open={open}
      onClose={onClose}
      styles={{
        header: {
          background: headerBg,
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          borderBottom: '1px solid var(--glass-border)',
        },
        body: {
          background: bodyBg,
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          padding: 24,
        },
        mask: { backdropFilter: 'blur(4px)' },
      }}
      footer={
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <Button type="primary" onClick={onClose}>
            {`Show ${formatMovieCount(resultCount)}`}
          </Button>
        </div>
      }
    >
      <SectionLabel first>Categories</SectionLabel>
      {CATEGORY_FACETS.map((facet, i) => renderFacet(facet, i === CATEGORY_FACETS.length - 1))}

      <SectionLabel>Data quality</SectionLabel>
      {QUALITY_FACETS.map((facet, i) => renderFacet(facet, i === QUALITY_FACETS.length - 1))}

      <SectionLabel>Ranges</SectionLabel>
      <FieldLabel>Release Year</FieldLabel>
      <RangeSlider
        label="Release year"
        min={yearMin}
        max={yearMax}
        value={filters.yearRange ?? [yearMin, yearMax]}
        disabled={yearMin === yearMax}
        onCommit={commitRange('yearRange', yearMin, yearMax)}
        formatValue={String}
      />

      <FieldLabel>Vote Average</FieldLabel>
      <RangeSlider
        label="Vote average"
        min={0}
        max={10}
        step={0.1}
        value={filters.voteRange ?? [0, 10]}
        onCommit={commitRange('voteRange', 0, 10)}
        formatValue={(v) => v.toFixed(1)}
      />

      <FieldLabel>Runtime (min)</FieldLabel>
      <RangeSlider
        label="Runtime"
        min={runtimeMin}
        max={runtimeMax}
        value={filters.runtimeRange ?? [runtimeMin, runtimeMax]}
        disabled={runtimeMin === runtimeMax}
        onCommit={commitRange('runtimeRange', runtimeMin, runtimeMax)}
        formatValue={String}
      />

      <FieldLabel>Box Office Revenue</FieldLabel>
      <RangeSlider
        label="Box office revenue"
        min={revenueMin}
        max={revenueMax}
        step={niceStep((revenueMax - revenueMin) / 100)}
        scale={revenueScale}
        value={filters.revenueRange ?? [revenueMin, revenueMax]}
        disabled={revenueMin === revenueMax}
        onCommit={commitRange('revenueRange', revenueMin, revenueMax)}
        formatValue={formatRevenue}
      />
    </Drawer>
  );
};

export default FiltersDrawer;
