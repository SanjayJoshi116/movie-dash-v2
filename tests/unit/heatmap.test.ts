import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cellShortText, cellValue, decadeGenreMatrix, formatCell, keyLabel, shownRange } from '../../src/utils/heatmap';
import { movie } from './fixtures';

const rows = [
  movie({ 'Release Year': '1994', Genres: 'Drama, Crime' }),
  movie({ 'Release Year': '1999', Genres: 'Drama' }),
  movie({ 'Release Year': '1995', Genres: 'Western' }), // not a top genre, still a 1990s film
  movie({ 'Release Year': '2003', Genres: 'Crime' }),
  movie({ 'Release Year': '', Genres: 'Drama' }), // undated: no cell
];

test('counts per decade and genre; decades ascending; undated left out', () => {
  const m = decadeGenreMatrix(rows, ['Drama', 'Crime']);
  assert.deepEqual(m.decades, [1990, 2000]);
  assert.deepEqual(m.counts, [[2, 1], [0, 1]]);
  assert.deepEqual(m.genreTotals, [2, 2]);
});

test('decade totals include films without a top genre', () => {
  assert.deepEqual(decadeGenreMatrix(rows, ['Drama', 'Crime']).decadeTotals, [3, 1]);
});

test('shares of the decade and of the genre', () => {
  const m = decadeGenreMatrix(rows, ['Drama', 'Crime']);
  assert.equal(cellValue('count', m, 0, 0), 2);
  assert.equal(Math.round(cellValue('decade', m, 0, 0)), 67);
  assert.equal(cellValue('genre', m, 0, 0), 100);
  assert.equal(cellValue('genre', m, 1, 1), 50);
});

test('a zero total gives 0, not NaN', () => {
  const m = decadeGenreMatrix(rows, ['Drama', 'Horror']);
  assert.equal(cellValue('genre', m, 0, 1), 0);
});

test('a genre repeated in one row counts once', () => {
  const m = decadeGenreMatrix([movie({ 'Release Year': '2001', Genres: 'Drama, Drama' })], ['Drama']);
  assert.deepEqual(m.counts, [[1]]);
});

test('cell text per mode', () => {
  assert.equal(formatCell('count', 1, 1990, 'Drama'), '1 movie');
  assert.equal(formatCell('count', 14, 1990, 'Drama'), '14 movies');
  assert.equal(formatCell('decade', 66.7, 1990, 'Drama'), '67% of the 1990s');
  assert.equal(formatCell('genre', 50, 1990, 'Drama'), '50% of Drama films');
});

test('cellShortText, keyLabel and shownRange (chart-readability key and cell values)', () => {
  assert.equal(cellShortText('count', 1234), '1,234');
  assert.equal(cellShortText('decade', 23.4), '23%');
  assert.equal(keyLabel('count', 1), '1 movie');
  assert.equal(keyLabel('count', 120), '120 movies');
  assert.equal(keyLabel('genre', 37.6), '38%');
  assert.deepEqual(shownRange([0, 3, 1, 0, 120]), { min: 1, max: 120 });
  assert.equal(shownRange([0, 0]), null);
});
