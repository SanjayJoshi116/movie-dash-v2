import { test } from 'node:test';
import assert from 'node:assert/strict';
import { countryCounts, overviewFigures } from '../../src/utils/overviewFigures';
import { movie } from './fixtures';

test('no known runtime: every runtime figure is null, not 0', () => {
  const f = overviewFigures([movie({ Runtime: '0' }), movie({ Runtime: '' })]);
  assert.equal(f.avgRuntime, null);
  assert.equal(f.longest, null);
  assert.equal(f.shortest, null);
  assert.equal(f.totalRuntime, null);
  assert.deepEqual(f.longestFilms, []);
  assert.deepEqual(f.shortestFilms, []);
});

test('average, extremes and total over known runtimes only', () => {
  const f = overviewFigures([movie({ Runtime: '100' }), movie({ Runtime: '0' }), movie({ Runtime: '140' })]);
  assert.equal(f.avgRuntime, 120);
  assert.equal(f.longest, 140);
  assert.equal(f.shortest, 100);
  assert.equal(f.totalRuntime, 240);
});

test('ties keep every film, in catalogue order', () => {
  const a = movie({ 'Movie ID': 'a', Runtime: '80' });
  const b = movie({ 'Movie ID': 'b', Runtime: '120' });
  const c = movie({ 'Movie ID': 'c', Runtime: '80' });
  const f = overviewFigures([a, b, c]);
  assert.deepEqual(f.shortestFilms, [a, c]);
  assert.deepEqual(f.longestFilms, [b]);
});

test('fractional runtimes are floored, so 80.6 ties with 80', () => {
  const a = movie({ 'Movie ID': 'a', Runtime: '80.6' });
  const b = movie({ 'Movie ID': 'b', Runtime: '80' });
  const f = overviewFigures([a, b]);
  assert.equal(f.shortest, 80);
  assert.deepEqual(f.shortestFilms, [a, b]);
});

test('earliest and latest year; none without a year', () => {
  const f = overviewFigures([movie({ 'Release Year': '1954' }), movie({ 'Release Year': '2001' }), movie()]);
  assert.equal(f.earliest, 1954);
  assert.equal(f.latest, 2001);
  assert.equal(overviewFigures([movie()]).earliest, null);
});

test('country counts: a co-production counts toward each country', () => {
  assert.deepEqual(countryCounts([
    movie({ 'Production Country': 'United Kingdom, United States of America' }),
    movie({ 'Production Country': 'France' }),
    movie({ 'Production Country': 'United States of America' }),
  ]), { 'United States of America': 2, 'United Kingdom': 1, France: 1 });
});
