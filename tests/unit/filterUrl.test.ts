import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canonicalSearch, filtersFromSearch, filtersToSearch } from '../../src/utils/filterUrl';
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
