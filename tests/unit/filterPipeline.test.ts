import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_FILTERS, KEYWORDS_COLUMN, type FilterState, type ListFilterKey, type Movie } from '../../src/types/movie';
import { LIST_FACETS, RANGE_FACETS, facetValues, isMatchAll, type RangeFilterKey } from '../../src/utils/filterFacets';
import { filtersToSearch } from '../../src/utils/filterUrl';
import { filtersFromAddress, sanitizeFilters } from '../../src/hooks/usePersistedFilters';
import { filterMovies } from '../../src/utils/filterMovies';
import { buildFilterChips, isFiltersActive } from '../../src/utils/filterChips';
import { mergeDrilldown } from '../../src/utils/drilldownScope';
import { movieNumbers } from '../../src/utils/movieNumbers';
import { searchTokens } from '../../src/utils/searchTokens';
import { int, mulberry32, pick, seedLabel, seeds, type Rand } from '../seeded';
import { movie } from './fixtures';

// Generated filter-pipeline properties (`filter-pipeline-properties`): the address encoding, the
// chips, the predicate's ranges and the Stats drill-down merge checked against each other on seeded
// random filter states and movies. Fixed seeds, so every run tests the same cases; a failure names
// its seed and the state as JSON, and MOVIE_DASH_SEED=<n> replays it (tests/seeded.ts).

const SEED_COUNT = 30;
const ROWS_PER_CASE = 40;

// Every special character is built from its code point (CLAUDE.md "Known gotchas").
const ch = (...codes: number[]) => String.fromCodePoint(...codes);

/** Names as they appear in comma-joined cells (no commas inside: the catalogue format replaces them). */
const NAMES = ['Drama', 'Comedy', 'Science Fiction', `Am${ch(0xe9)}lie Studio`, `Bj${ch(0xf6)}rk`, "O'Brien", 'Jane "JJ" Doe',
  'United Kingdom', 'France', ch(0x5e9, 0x5dc, 0x5d5, 0x5dd), `Crew ${ch(0x1f3ac)}`, 'heist', 'time travel'];
/** Filter values no movie holds, as an address or an old session could carry them. */
const ODD_VALUES = ['Smith, Jr.', ' padded ', 'Drama ', ' ', 'drama', 'EN', ' Fr ', 'nobody', `e${ch(0x301)}`];
const LANGUAGES = ['en', 'fr', 'EN', ' de ', 'hi', ''];

const maybe = (rand: Rand, p: number) => rand() < p;
const some = <T>(rand: Rand, items: readonly T[], min: number, max: number): T[] =>
  [...new Set(Array.from({ length: int(rand, min, max) }, () => pick(rand, items)))];
const decimals = (rand: Rand, lo: number, hi: number) => Number((lo + rand() * (hi - lo)).toFixed(int(rand, 0, 3)));

/** One catalogue row; numbers are sometimes unknown (blank, 0 or unparseable), as in real data. */
function genRow(rand: Rand, i: number): Movie {
  const num = (known: () => string) => (maybe(rand, 0.2) ? pick(rand, ['', '0', 'N/A']) : known());
  const names = (max: number) => (maybe(rand, 0.15) ? '' : some(rand, NAMES, 1, max).join(', '));
  const row = movie({
    'Movie ID': String(i + 1),
    Name: `${pick(rand, NAMES)} ${i + 1}`,
    Language: pick(rand, LANGUAGES),
    Runtime: num(() => String(int(rand, 1, 240))),
    'Release Year': num(() => String(int(rand, 1920, 2030))),
    Genres: names(3),
    Director: maybe(rand, 0.2) ? '' : pick(rand, [...NAMES, 'Smith, Jr.']),
    'Actors/Actresses': names(4),
    'Production Company': names(2),
    'Production Country': names(2),
    'Box Office Revenue': num(() => String(int(rand, 1, 3_000_000_000))),
    'Vote Average': num(() => String(decimals(rand, 0.1, 10))),
    'Release Date': maybe(rand, 0.3) ? '' : `${int(rand, 1920, 2030)}-03-01`,
    'Poster URL': maybe(rand, 0.3) ? '' : 'https://image.tmdb.org/t/p/w500/x.jpg',
  });
  return { ...row, [KEYWORDS_COLUMN]: names(3) } as Movie;
}

const knownValues = (rows: readonly Movie[], key: RangeFilterKey): number[] => {
  const facet = RANGE_FACETS.find((f) => f.key === key)!;
  return rows.map((m) => facet.value(movieNumbers(m))).filter((v): v is number => v !== null);
};

/** A sorted range: from the rows' known values, a one-value span, or bounds outside the data. */
function genRange(rand: Rand, rows: readonly Movie[], key: RangeFilterKey): [number, number] {
  const known = knownValues(rows, key);
  const r = rand();
  if (known.length > 0 && r < 0.6) {
    const a = pick(rand, known);
    const b = pick(rand, known);
    return a <= b ? [a, b] : [b, a];
  }
  if (known.length > 0 && r < 0.75) {
    const v = pick(rand, known);
    return [v, v];
  }
  const lo = decimals(rand, 0, 5000);
  return [lo, lo + decimals(rand, 0, 5000)];
}

/** A search: words from the rows' names, a quoted phrase, or one with no words at all. */
function genSearch(rand: Rand, rows: readonly Movie[]): string {
  const r = rand();
  if (r < 0.4) return '';
  if (r < 0.5) return pick(rand, ['   ', '""', '“ ”', '"']);
  const words = some(rand, rows.flatMap((m) => m.Name.split(' ')).concat(NAMES), 1, 2);
  if (r < 0.7) return `"${words.join(' ')}"`;
  return `${maybe(rand, 0.3) ? ' ' : ''}${words.join(' ')}${maybe(rand, 0.3) ? '  ' : ''}`;
}

/** A filter state the app could hold: generated from the facet tables, then sanitized (design 2). */
function genState(rand: Rand, rows: readonly Movie[]): FilterState {
  const state: FilterState = { ...DEFAULT_FILTERS, search: genSearch(rand, rows) };
  for (const facet of LIST_FACETS) {
    if (!maybe(rand, 0.35)) continue;
    const pool = facet.options
      ? [...facet.options.map((o) => o.value), 'bogus']
      : [...new Set(rows.flatMap((m) => facetValues(m, facet)))].concat(ODD_VALUES);
    state[facet.key] = Array.from({ length: int(rand, 1, 3) }, () => pick(rand, pool));
  }
  state.matchAll = LIST_FACETS.filter((f) => f.multi && maybe(rand, 0.4)).map((f) => f.key);
  for (const range of RANGE_FACETS) {
    if (maybe(rand, 0.3)) state[range.key] = genRange(rand, rows, range.key);
  }
  return sanitizeFilters(state, DEFAULT_FILTERS);
}

/**
 * What a state reads back as after the address (design 3, the documented rules, written once): a
 * search with no words is no search and the rest is trimmed; list values are read through the facet's
 * `normalizeParam` (language: trimmed, lower-cased), a value left empty is dropped, repeats are kept
 * once; "all" mode survives only with a selection.
 */
function expectedAfterAddress(state: FilterState): FilterState {
  const out: FilterState = { ...state, search: searchTokens(state.search).length > 0 ? state.search.trim() : '' };
  for (const facet of LIST_FACETS) {
    // Stated here, not read from facet.normalizeParam, so a change to the rule fails the test.
    const read = facet.key === 'languages' ? state[facet.key].map((v) => v.trim().toLowerCase()) : state[facet.key];
    out[facet.key] = [...new Set(read.filter((v) => v !== ''))];
  }
  out.matchAll = LIST_FACETS.filter((f) => isMatchAll({ ...out, matchAll: state.matchAll }, f)).map((f) => f.key);
  return out;
}

/** Runs `check` for every seed with fresh rows and a fresh state; its messages carry the seed and state. */
function forEachCase(check: (c: { rand: Rand; rows: Movie[]; state: FilterState; label: string }) => void) {
  for (const seed of seeds(SEED_COUNT)) {
    const rand = mulberry32(seed);
    const rows = Array.from({ length: ROWS_PER_CASE }, (_, i) => genRow(rand, i));
    const state = genState(rand, rows);
    check({ rand, rows, state, label: `${seedLabel(seed)}, state ${JSON.stringify(state)}` });
  }
}

const ids = (movies: readonly Movie[]) => movies.map((m) => m['Movie ID']);
const readBack = (search: string) => filtersFromAddress(search, DEFAULT_FILTERS) ?? DEFAULT_FILTERS;

// spec: dev-quality-gates | A filter state that doesn't survive the address
// spec: dev-quality-gates | The filter pipeline is tested on generated filter combinations | Replaying a failure
test('property: a filter state reads back from its address, apart from the documented rules', () => {
  forEachCase(({ state, label }) => {
    const search = filtersToSearch(state);
    const read = readBack(search);
    assert.deepEqual(read, expectedAfterAddress(state), `${label}, address ${JSON.stringify(search)}`);
    // And the state read back is a fixed point: its own address reads back unchanged. (The first
    // address needn't be: `lang` values are normalised on read.)
    const again = filtersToSearch(read);
    assert.deepEqual(readBack(again), read, `${label}, second address ${JSON.stringify(again)}`);
  });
});

test('property: one chip per active part; removing a chip removes only that part', () => {
  forEachCase(({ state, label }) => {
    const changes: FilterState[] = [];
    const chips = buildFilterChips(state, (next) => { changes.push(next); });
    const expected = (searchTokens(state.search).length > 0 ? 1 : 0)
      + LIST_FACETS.reduce((n, f) => n + state[f.key].length, 0)
      + RANGE_FACETS.filter((f) => state[f.key] !== null).length;
    assert.equal(chips.length, expected, label);
    assert.equal(isFiltersActive(state), chips.length > 0, label);
    const keys = chips.map((c) => c.key);
    assert.equal(new Set(keys).size, keys.length, `${label}: chip keys repeat`);
    for (const chip of chips) {
      const before = changes.length;
      chip.onClose();
      const changed = changes[before];
      assert.ok(changed, `${label}: removing ${chip.key} changed nothing`);
      const after = buildFilterChips(changed, () => {}).map((c) => c.key);
      assert.deepEqual(after, keys.filter((k) => k !== chip.key), `${label}: removing ${chip.key}`);
    }
  });
});

test('property: a range from the lowest to the highest known value leaves out only unknowns', () => {
  forEachCase(({ rows, state, label }) => {
    for (const range of RANGE_FACETS) {
      const known = knownValues(rows, range.key);
      if (known.length === 0) continue;
      const full: [number, number] = [Math.min(...known), Math.max(...known)];
      const without = filterMovies(rows, { ...state, [range.key]: null }, state.search);
      const withFull = filterMovies(rows, { ...state, [range.key]: full }, state.search);
      const expected = without.filter((m) => range.value(movieNumbers(m)) !== null);
      assert.deepEqual(ids(withFull), ids(expected), `${label}, ${range.key} ${JSON.stringify(full)}`);
    }
  });
});

/**
 * A drill-down as a chart sends it: one value for one or two list filters (a bar, a segment, a
 * director × actor pair), sometimes with a range (a decade, a bucket). Values come from the rows or
 * the scope's own selection, so every merge branch is reached.
 */
function genPreset(rand: Rand, rows: readonly Movie[], scope: FilterState): Partial<FilterState> {
  const preset: Partial<FilterState> = {};
  const facets = some(rand, LIST_FACETS.filter((f) => !f.options), maybe(rand, 0.2) ? 0 : 1, 2);
  for (const facet of facets) {
    const own = scope[facet.key];
    const pool = own.length > 0 && maybe(rand, 0.5) ? own : [...new Set(rows.flatMap((m) => facetValues(m, facet)))];
    if (pool.length > 0) preset[facet.key as ListFilterKey] = [pick(rand, pool)];
  }
  if (facets.length === 0 || maybe(rand, 0.3)) {
    const range = pick(rand, RANGE_FACETS);
    preset[range.key] = genRange(rand, rows, range.key);
  }
  return preset;
}

// spec: dev-quality-gates | A drill-down that widens the scope
test('property: a drill-down merged into a scope never matches a movie outside the scope or the preset', () => {
  forEachCase(({ rand, rows, state, label: caseLabel }) => {
    // The generated scope is often so narrow that nothing matches; each of its parts alone is a
    // light scope (one list filter with its mode, or one range) where widening would show.
    const parts: FilterState[] = [
      ...LIST_FACETS.filter((f) => state[f.key].length > 0).map((f) => ({
        ...DEFAULT_FILTERS, [f.key]: state[f.key], matchAll: state.matchAll.filter((k) => k === f.key),
      })),
      ...RANGE_FACETS.filter((f) => state[f.key] !== null).map((f) => ({ ...DEFAULT_FILTERS, [f.key]: state[f.key] })),
    ];
    for (const scope of [state, ...parts]) {
      const label = scope === state ? caseLabel : `${caseLabel}, scope part ${JSON.stringify(scope)}`;
      const inScope = new Set(ids(filterMovies(rows, scope, scope.search)));
      for (let i = 0; i < 6; i++) {
        const preset = genPreset(rand, rows, scope);
        const result = mergeDrilldown(scope, preset);
        const inPreset = new Set(ids(filterMovies(rows, { ...DEFAULT_FILTERS, ...preset }, '')));
        const where = `${label}, drill-down ${JSON.stringify(preset)}`;
        if (result.kind === 'ok') {
          const merged = ids(filterMovies(rows, result.filters, result.filters.search));
          const outside = merged.filter((id) => !inScope.has(id) || !inPreset.has(id));
          assert.deepEqual(outside, [], `${where}: merged ${JSON.stringify(result.filters)} widened`);
        } else if (result.kind === 'empty') {
          assert.deepEqual([...inScope].filter((id) => inPreset.has(id)), [], `${where}: merge said empty, but these match scope and drill-down`);
        }
        // 'inexpressible' makes no claim: Stats explains it instead of navigating.
      }
    }
  });
});
