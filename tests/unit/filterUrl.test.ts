import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canonicalSearch, filtersFromSearch, filtersToSearch, hasSortParam, movieIdFromSearch, moviesSearch, sortFromSearch, statsSearch } from '../../src/utils/filterUrl';
import { filtersFromAddress } from '../../src/hooks/usePersistedFilters';
import { DEFAULT_FILTERS, type FilterState } from '../../src/types/movie';

const state = (fields: Partial<FilterState>): FilterState => ({ ...DEFAULT_FILTERS, ...fields });
/** What the Movies page does with an address: parse, merge over the defaults, sanitize. */
const fromAddress = (search: string): FilterState | null => {
  return filtersFromAddress(search, DEFAULT_FILTERS);
};

test('filtersToSearch: no active filter is an empty query', () => {
  assert.equal(filtersToSearch(DEFAULT_FILTERS), '');
  assert.equal(filtersToSearch(state({ search: '   ' })), '');
});

test('filtersToSearch: fixed order, repeated list parameters, lo-hi ranges', () => {
  const s = filtersToSearch(state({
    revenueRange: [1000000, 2500000000],
    genres: ['Drama', 'Crime'],
    search: ' nolan ',
    yearRange: [2010, 2015],
    languages: ['en'],
    voteRange: [2, 3.999],
  }));
  assert.equal(s, 'q=nolan&lang=en&genre=Drama&genre=Crime&year=2010-2015&vote=2-3.999&revenue=1000000-2500000000');
});

test('filtersToSearch: an explicit search (the debounced one) replaces the state\'s', () => {
  assert.equal(filtersToSearch(state({ search: 'typing…' }), 'nol'), 'q=nol');
  assert.equal(filtersToSearch(state({ search: 'typing…' }), ''), '');
});

test('round trip: every representative state comes back unchanged', () => {
  const cases: FilterState[] = [
    state({ genres: ['Drama'] }),
    state({ search: 'Amélie & co, Paris', directors: ['Lee, Ang', 'Jean-Pierre Jeunet'] }),
    state({ languages: ['en', 'hi'], runtimeRange: [90, 120], voteRange: [7, 10] }),
    state({ yearRange: [1990, 1999], revenueRange: [0, 999999999] }),
    state({ search: '100% = 1+1?', genres: ['Science Fiction'] }),
  ];
  for (const filters of cases) {
    assert.deepEqual(fromAddress(`?${filtersToSearch(filters)}`), filters, JSON.stringify(filters));
  }
});

test('filtersFromSearch: an address without filter parameters carries no filters', () => {
  assert.equal(filtersFromSearch(''), null);
  assert.equal(filtersFromSearch('?'), null);
  assert.equal(filtersFromSearch('?utm=x&tab=people'), null);
});

test('filtersFromSearch: an invalid value leaves that filter at its default, the rest apply', () => {
  assert.deepEqual(fromAddress('?genre=Drama&year=banana'), state({ genres: ['Drama'] }));
  for (const bad of ['2015-2010', '2010', '2010-', '-2010', '1-2-3', '1e3-2e3', '-5-10', '']) {
    assert.deepEqual(fromAddress(`?year=${bad}`), DEFAULT_FILTERS, `year=${bad}`);
  }
});

test('filtersFromSearch: empty list values are dropped; unknown parameters ignored', () => {
  assert.deepEqual(fromAddress('?genre=&genre=Drama&foo=1'), state({ genres: ['Drama'] }));
});

test('filtersFromSearch: language codes are trimmed and lower-cased, like the stored ones', () => {
  assert.deepEqual(fromAddress('?lang=EN&lang=%20fr%20&lang=%20'), state({ languages: ['en', 'fr'] }));
});

test('canonicalSearch: matches what filtersToSearch writes', () => {
  const written = filtersToSearch(state({ search: 'a b', genres: ['Sci-Fi & Fantasy'] }));
  assert.equal(canonicalSearch(`?${written}`), written);
  assert.equal(canonicalSearch('?q=a%20b&genre=Sci-Fi%20%26%20Fantasy'), written);
  assert.equal(canonicalSearch(''), '');
});

test('filtersToSearch: new list filters follow the old ones, then `all`, then the ranges', () => {
  const s = filtersToSearch(state({
    yearRange: [2010, 2015],
    missing: ['poster'],
    keywords: ['heist'],
    companies: ['Pixar'],
    countries: ['Japan'],
    actors: ['Tom Hanks'],
    genres: ['Action', 'Comedy'],
    matchAll: ['genres'],
  }));
  assert.equal(s, 'genre=Action&genre=Comedy&actor=Tom+Hanks&country=Japan&company=Pixar&keyword=heist&missing=poster&all=genre&year=2010-2015');
});

test('filtersToSearch: an "all" mode without a selection is not written', () => {
  assert.equal(filtersToSearch(state({ matchAll: ['actors'], genres: ['Drama'] })), 'genre=Drama');
});

test('round trip: new list filters and "all" modes come back unchanged', () => {
  const cases: FilterState[] = [
    state({ actors: ['Tom Hanks', 'Meg Ryan'], matchAll: ['actors'] }),
    state({ genres: ['Action', 'Comedy'], keywords: ['heist, caper'], matchAll: ['genres'] }),
    state({ countries: ['United Kingdom'], companies: ['A24'], missing: ['poster', 'date'] }),
  ];
  for (const filters of cases) {
    assert.deepEqual(fromAddress(`?${filtersToSearch(filters)}`), filters, JSON.stringify(filters));
  }
});

test('filtersFromSearch: unknown missing-data options and `all` names are dropped', () => {
  assert.deepEqual(fromAddress('?missing=poster&missing=banana'), state({ missing: ['poster'] }));
  assert.deepEqual(fromAddress('?genre=Drama&all=genre&all=director&all=bogus'), state({ genres: ['Drama'], matchAll: ['genres'] }));
  // A mode alone filters nothing, and an address with only `all` carries no filters.
  assert.equal(filtersFromSearch('?all=genre'), null);
});

test('old addresses keep their canonical form', () => {
  const old = 'q=nolan&lang=en&genre=Drama&director=Christopher+Nolan&year=2010-2015&vote=7-10&runtime=90-120&revenue=1000000-2000000';
  const filters = fromAddress(`?${old}`);
  assert.ok(filters);
  assert.equal(filtersToSearch(filters), old);
});

test('a search with no words (only quotes or spaces) writes no q', () => {
  assert.equal(filtersToSearch({ ...DEFAULT_FILTERS, search: '""' }), '');
  assert.equal(filtersToSearch({ ...DEFAULT_FILTERS, search: ' " ' }), '');
});

// ── The sort in the address (`movies-sort-model`) ──────────────────────────

test('moviesSearch: the filters, then sort', () => {
  const filters = state({ genres: ['Drama'], yearRange: [2010, 2015] });
  assert.equal(moviesSearch(filters, '', { field: 'vote', dir: 'desc' }), 'genre=Drama&year=2010-2015&sort=vote-desc');
  assert.equal(moviesSearch(filters, '', null), filtersToSearch(filters, ''));
  assert.equal(moviesSearch(DEFAULT_FILTERS, '', { field: 'name', dir: 'asc' }), 'sort=name-asc');
  assert.equal(moviesSearch(DEFAULT_FILTERS, '', null), '');
});

test('sort round-trips through the address; an invalid one reads as none', () => {
  const search = moviesSearch(state({ search: 'nolan' }), 'nolan', { field: 'released', dir: 'asc' });
  assert.deepEqual(sortFromSearch(search), { field: 'released', dir: 'asc' });
  assert.equal(canonicalSearch(`?${search}`), search);
  assert.equal(sortFromSearch('?sort=banana&genre=Drama'), null);
  assert.equal(sortFromSearch('?genre=Drama'), null);
  assert.equal(hasSortParam('?sort=banana'), true);
  assert.equal(hasSortParam('?genre=Drama'), false);
});

test('sort is not a filter: an address with only a sort carries no filters', () => {
  assert.equal(filtersFromSearch('?sort=vote-desc'), null);
  assert.equal(fromAddress('?sort=vote-desc'), null);
  assert.deepEqual(filtersFromSearch('?sort=vote-desc&genre=Drama'), { genres: ['Drama'] });
});

// ── The open movie in the address (`movie-drawer-navigation`) ──────────────

test('moviesSearch: movie comes last; an impossible id is dropped', () => {
  const filters = state({ genres: ['Drama'] });
  assert.equal(moviesSearch(filters, '', { field: 'vote', dir: 'desc' }, '603'), 'genre=Drama&sort=vote-desc&movie=603');
  assert.equal(moviesSearch(DEFAULT_FILTERS, '', null, '603'), 'movie=603');
  assert.equal(moviesSearch(DEFAULT_FILTERS, '', null, 'a b'), '');
  assert.equal(moviesSearch(DEFAULT_FILTERS, '', null, 'x'.repeat(33)), '');
});

test('movieIdFromSearch reads a valid id only, and movie is not a filter', () => {
  assert.equal(movieIdFromSearch('?movie=603&genre=Drama'), '603');
  assert.equal(movieIdFromSearch('?genre=Drama'), null);
  assert.equal(movieIdFromSearch('?movie='), null);
  assert.equal(movieIdFromSearch(`?movie=${'1'.repeat(33)}`), null);
  assert.equal(filtersFromSearch('?movie=603'), null);
  assert.equal(fromAddress('?movie=603&sort=name-asc'), null);
});

// ── The Stats scope in the address (`stats-scope-in-address`) ───────────────

test('statsSearch: an unscoped page is only the tab', () => {
  assert.equal(statsSearch('ratings', DEFAULT_FILTERS), 'tab=ratings');
  assert.equal(statsSearch('overview', state({ search: '  ' })), 'tab=overview');
});

test('statsSearch: tab first, then the filter parameters in their fixed order', () => {
  const filters = state({ yearRange: [1990, 1999], genres: ['Drama', 'Comedy'], matchAll: ['genres'], search: ' nolan ' });
  assert.equal(statsSearch('people', filters), 'tab=people&q=nolan&genre=Drama&genre=Comedy&all=genre&year=1990-1999');
  assert.deepEqual(fromAddress(`?${statsSearch('people', filters)}`), { ...filters, search: 'nolan' });
});

test('statsSearch: Movies-only parameters (sort, movie) are never written', () => {
  const s = statsSearch('overview', state({ genres: ['Drama'] }));
  assert.equal(new URLSearchParams(s).has('sort'), false);
  assert.equal(new URLSearchParams(s).has('movie'), false);
  // And a Stats address that has them reads the same filters as one without.
  assert.deepEqual(fromAddress('?tab=overview&genre=Drama&sort=vote-desc&movie=603'), state({ genres: ['Drama'] }));
});
