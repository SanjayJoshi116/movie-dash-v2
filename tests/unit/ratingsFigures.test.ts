import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ratingsFigures, VOTE_BAND_NOTE } from '../../src/utils/ratingsFigures';
import { CATEGORY_MINIMUM_NOTE } from '../../src/utils/statsHelpers';
import { movie } from './fixtures';
import type { Movie } from '../../src/types/movie';

const films = (n: number, fields: Partial<Movie>): Movie[] =>
  Array.from({ length: n }, () => movie(fields));

test('a genre with fewer than 5 rated films is left out when 3 genres have enough, with the note', () => {
  const f = ratingsFigures([
    ...films(5, { Genres: 'Drama', 'Vote Average': '6.0' }),
    ...films(5, { Genres: 'Action', 'Vote Average': '6.5' }),
    ...films(5, { Genres: 'Comedy', 'Vote Average': '7.0' }),
    ...films(3, { Genres: 'Western', 'Vote Average': '9.0' }),
  ]);
  assert.deepEqual(f.genreAverages.labels, ['Comedy', 'Action', 'Drama']);
  assert.deepEqual(f.genreAverages.counts, [5, 5, 5]);
  assert.equal(f.genreAverages.coverage?.note, CATEGORY_MINIMUM_NOTE);
});

test('a small catalogue keeps every rated genre', () => {
  const f = ratingsFigures([
    ...films(5, { Genres: 'Drama', 'Vote Average': '6.0' }),
    ...films(2, { Genres: 'Western', 'Vote Average': '9.0' }),
  ]);
  assert.deepEqual(f.genreAverages.labels, ['Western', 'Drama']);
  assert.equal(f.genreAverages.coverage, null);
});

test('a few-vote language is averaged over all its rated films', () => {
  const f = ratingsFigures([
    ...films(4, { Language: 'kn', 'Vote Average': '6.0', 'Vote Count': '3' }),
    movie({ Language: 'kn', 'Vote Average': '8.0', 'Vote Count': '900' }),
    movie({ Language: '', 'Vote Average': '5.0' }),
    movie({ Language: 'fr', 'Vote Average': '0' }),
  ]);
  assert.deepEqual(f.languageAverages.codes, ['kn']);
  assert.deepEqual(f.languageAverages.values, [6.4]);
  assert.deepEqual(f.languageAverages.counts, [5]);
  assert.ok(!f.languageAverages.labels.includes('Unknown'));
});

test('year averages: every year in the span, gaps null with 0 films', () => {
  const f = ratingsFigures([
    movie({ 'Release Year': '1962', 'Vote Average': '7.0' }),
    movie({ 'Release Year': '1964', 'Vote Average': '8.0' }),
    movie({ 'Release Year': '1964', 'Vote Average': '6.0' }),
    movie({ 'Release Year': '1963', 'Vote Average': '0' }),
  ]);
  assert.deepEqual(f.yearAverages.labels, ['1962', '1963', '1964']);
  assert.deepEqual(f.yearAverages.values, [7, null, 7]);
  assert.deepEqual(f.yearAverages.counts, [1, 0, 2]);
});

test('vote distribution and scatter leave out unrated films and say so', () => {
  const f = ratingsFigures([
    movie({ Name: 'Big', 'Vote Average': '8.3', 'Vote Count': '36110' }),
    movie({ Name: 'Rated, no count', 'Vote Average': '6.0', 'Vote Count': '0' }),
    movie({ Name: 'Unrated', 'Vote Average': '0', 'Vote Count': '0' }),
  ]);
  assert.equal(f.voteDistribution.values.reduce((a, b) => (a ?? 0) + (b ?? 0), 0), 2);
  assert.deepEqual(f.voteDistribution.coverage, { known: 2, total: 3, what: 'rated' });
  assert.deepEqual(f.scatter.points, [{ name: 'Big', x: 36110, y: 8.3 }]);
  assert.deepEqual(f.scatter.coverage, { known: 1, total: 3, what: 'rated, with votes' });
});

test('scatter: the film behind each point, and the vote band only while the 50-vote rule applies', () => {
  const voted = Array.from({ length: 10 }, (_, i) => movie({ 'Movie ID': String(i + 1), 'Vote Average': '7.0', 'Vote Count': '500' }));
  const few = movie({ 'Movie ID': '11', Name: 'Few', 'Vote Average': '9.0', 'Vote Count': '3' });
  const withRule = ratingsFigures([...voted, few]);
  assert.equal(withRule.scatter.voteFloor, 50);
  assert.equal(withRule.scatter.films[10], few);
  assert.equal(withRule.scatter.coverage?.note, VOTE_BAND_NOTE);

  const small = ratingsFigures([...voted.slice(0, 9), few]);
  assert.equal(small.scatter.voteFloor, null);
  assert.equal(small.scatter.coverage, null);
});

test('language averages: highest average first, the code behind each label', () => {
  const f = ratingsFigures([
    ...films(5, { Language: 'en', 'Vote Average': '6.0' }),
    ...films(5, { Language: 'ja', 'Vote Average': '8.0' }),
    ...films(5, { Language: 'fr', 'Vote Average': '7.0' }),
    ...films(2, { Language: 'de', 'Vote Average': '9.5' }),
  ]);
  assert.deepEqual(f.languageAverages.codes, ['ja', 'fr', 'en']);
  assert.deepEqual(f.languageAverages.labels, ['Japanese', 'French', 'English']);
  assert.equal(f.languageAverages.coverage?.note, CATEGORY_MINIMUM_NOTE);
});
