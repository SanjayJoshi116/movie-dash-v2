import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mergeDrilldown } from '../../src/utils/drilldownScope';
import { DEFAULT_FILTERS, type FilterState } from '../../src/types/movie';

const state = (fields: Partial<FilterState>): FilterState => ({ ...DEFAULT_FILTERS, ...fields });
const ok = (filters: FilterState) => ({ kind: 'ok', filters });

test('no scope: the preset over the defaults', () => {
  assert.deepEqual(mergeDrilldown(DEFAULT_FILTERS, { genres: ['Drama'] }), ok(state({ genres: ['Drama'] })));
  assert.deepEqual(mergeDrilldown(DEFAULT_FILTERS, { yearRange: [1999, 1999] }), ok(state({ yearRange: [1999, 1999] })));
});

test('ranges: overlap intersects, no overlap is empty, a null side takes the other', () => {
  const scope = state({ yearRange: [2005, 2015] });
  assert.deepEqual(mergeDrilldown(scope, { yearRange: [2000, 2009] }), ok(state({ yearRange: [2005, 2009] })));
  assert.deepEqual(mergeDrilldown(scope, { yearRange: [1990, 1999] }), { kind: 'empty' });
  assert.deepEqual(mergeDrilldown(scope, { voteRange: [2, 3.999] }), ok(state({ yearRange: [2005, 2015], voteRange: [2, 3.999] })));
  assert.deepEqual(mergeDrilldown(scope, { genres: ['Drama'] }), ok(state({ yearRange: [2005, 2015], genres: ['Drama'] })));
});

test('list facet with an empty scope: the preset, "any"', () => {
  const scope = state({ languages: ['fr'] });
  assert.deepEqual(mergeDrilldown(scope, { genres: ['Drama'] }), ok(state({ languages: ['fr'], genres: ['Drama'] })));
});

test('"all" scope: the value is added, still "all"', () => {
  const scope = state({ genres: ['Drama', 'Crime'], matchAll: ['genres'] });
  assert.deepEqual(mergeDrilldown(scope, { genres: ['Comedy'] }), ok(state({ genres: ['Drama', 'Crime', 'Comedy'], matchAll: ['genres'] })));
  assert.deepEqual(mergeDrilldown(scope, { genres: ['Drama'] }), ok(scope));
});

test('one-value "any" scope: same value keeps it, another value on a multi facet is "all"', () => {
  const scope = state({ genres: ['Drama'] });
  assert.deepEqual(mergeDrilldown(scope, { genres: ['Drama'] }), ok(scope));
  assert.deepEqual(mergeDrilldown(scope, { genres: ['Comedy'] }), ok(state({ genres: ['Drama', 'Comedy'], matchAll: ['genres'] })));
});

test('one-value "any" scope on a single-valued facet: another value is empty', () => {
  assert.deepEqual(mergeDrilldown(state({ languages: ['en'] }), { languages: ['fr'] }), { kind: 'empty' });
  assert.deepEqual(mergeDrilldown(state({ directors: ['A'] }), { directors: ['B'] }), { kind: 'empty' });
});

test('multi-value "any" scope: a value inside narrows to it, one outside is inexpressible', () => {
  const scope = state({ genres: ['Drama', 'Horror'] });
  assert.deepEqual(mergeDrilldown(scope, { genres: ['Drama'] }), ok(state({ genres: ['Drama'] })));
  assert.deepEqual(mergeDrilldown(scope, { genres: ['Comedy'] }), { kind: 'inexpressible', facet: 'genres', value: 'Comedy' });
});

test('the scope\'s search and other filters are kept', () => {
  const scope = state({ search: 'nolan', countries: ['United Kingdom'], runtimeRange: [90, 120] });
  assert.deepEqual(mergeDrilldown(scope, { genres: ['Drama'] }), ok({ ...scope, genres: ['Drama'] }));
});

test('the scope is not mutated', () => {
  const scope = state({ genres: ['Drama'] });
  mergeDrilldown(scope, { genres: ['Comedy'] });
  assert.deepEqual(scope, state({ genres: ['Drama'] }));
});
