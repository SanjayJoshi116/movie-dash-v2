import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rankTopN, TOP_N_METRICS, type TopNMetricKey } from '../../src/utils/topNMetrics';
import { movie } from './fixtures';
import type { Movie } from '../../src/types/movie';

const TODAY = new Date(2026, 11, 11);
const names = (movies: Movie[], key: TopNMetricKey) => rankTopN(movies, key, TODAY).ranked.map((r) => r.movie.Name);
const shown = (movies: Movie[], key: TopNMetricKey) => rankTopN(movies, key, TODAY).ranked.map((r) => r.display);
let id = 0;
const row = (fields: Partial<Movie>) => movie({ 'Movie ID': String(++id), ...fields });

test('seven metrics, no popularity', () => {
  assert.deepEqual(TOP_N_METRICS.map((m) => m.label),
    ['Highest Rated', 'Lowest Rated', 'Most Voted', 'Longest Runtime', 'Shortest Runtime', 'Most Recent', 'Oldest']);
  assert.ok(!TOP_N_METRICS.some((m) => (m.key as string) === 'most_popular'));
});

test('unknown values are left out of each metric', () => {
  const movies = [
    row({ Name: 'Unrated', 'Vote Average': '0', 'Vote Count': '0', Runtime: '0' }),
    row({ Name: 'Known', 'Vote Average': '6', 'Vote Count': '10', Runtime: '100', 'Release Date': '2001-01-15' }),
  ];
  for (const key of ['highest_rated', 'lowest_rated', 'most_voted', 'longest_runtime', 'shortest_runtime', 'most_recent', 'oldest'] as const) {
    assert.deepEqual(names(movies, key), ['Known'], key);
  }
});

test('Lowest Rated uses the vote rule: a one-vote low outlier is left out', () => {
  const many = Array.from({ length: 10 }, (_, i) => row({ Name: `Many ${i}`, 'Vote Average': String(5 + i * 0.1), 'Vote Count': '100' }));
  const movies = [...many, row({ Name: 'Outlier', 'Vote Average': '1', 'Vote Count': '1' })];
  const { ranked, cutoffApplied } = rankTopN(movies, 'lowest_rated', TODAY);
  assert.equal(cutoffApplied, true);
  assert.equal(ranked[0].movie.Name, 'Many 0');
  assert.ok(!ranked.some((r) => r.movie.Name === 'Outlier'));
  assert.ok(!names(movies, 'highest_rated').includes('Outlier'));
});

test('Most Recent leaves out future dates; Oldest falls back to the year, undated left out', () => {
  const movies = [
    row({ Name: 'Announced', 'Release Date': '2030-01-01', 'Release Year': '2030' }),
    row({ Name: 'Year only', 'Release Year': '1990' }),
    row({ Name: 'Feb 1990', 'Release Date': '1990-02-01', 'Release Year': '1990' }),
    row({ Name: 'Undated' }),
    row({ Name: 'Recent', 'Release Date': '2025-06-01', 'Release Year': '2025' }),
  ];
  assert.deepEqual(names(movies, 'most_recent'), ['Recent', 'Feb 1990', 'Year only']);
  assert.deepEqual(names(movies, 'oldest'), ['Year only', 'Feb 1990', 'Recent', 'Announced']);
  assert.deepEqual(shown(movies, 'oldest').slice(0, 2), ['1990', '01-02-1990']);
});

test('ties keep catalogue order', () => {
  const movies = [row({ Name: 'A', Runtime: '100' }), row({ Name: 'B', Runtime: '120' }), row({ Name: 'C', Runtime: '100' })];
  assert.deepEqual(names(movies, 'longest_runtime'), ['B', 'A', 'C']);
  assert.deepEqual(names(movies, 'shortest_runtime'), ['A', 'C', 'B']);
});

test('values are formatted from numbers', () => {
  const movies = [row({ 'Vote Average': '7.25', 'Vote Count': '36110', Runtime: '142.6' })];
  assert.deepEqual(shown(movies, 'highest_rated'), ['7.3 / 10']);
  assert.deepEqual(shown(movies, 'most_voted'), ['36,110 votes']);
  assert.deepEqual(shown(movies, 'longest_runtime'), ['142 min']);
});

test('at most n entries', () => {
  const movies = Array.from({ length: 15 }, (_, i) => row({ Runtime: String(90 + i) }));
  assert.equal(rankTopN(movies, 'longest_runtime', TODAY).ranked.length, 10);
  assert.equal(rankTopN(movies, 'longest_runtime', TODAY, 3).ranked.length, 3);
});

test('Most Recent leaves out an undated row whose year is in the future (B290)', () => {
  const movies = [
    row({ Name: 'Announced', 'Release Year': '2027', 'Release Date': '' }),
    row({ Name: 'Undated past', 'Release Year': '2020', 'Release Date': '' }),
    row({ Name: 'Dated', 'Release Year': '2019', 'Release Date': '2019-05-01' }),
  ];
  assert.deepEqual(names(movies, 'most_recent'), ['Undated past', 'Dated']);
});
