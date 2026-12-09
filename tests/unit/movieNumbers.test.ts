import { test } from 'node:test';
import assert from 'node:assert/strict';
import { movieNumbers, parseRevenue, parseVote } from '../../src/utils/movieNumbers';
import type { Movie } from '../../src/types/movie';

const movie = (fields: Partial<Movie>): Movie => fields as Movie;

test('movieNumbers: blank or unparseable fields are unknown', () => {
  const n = movieNumbers(movie({
    'Movie ID': 'x', 'Release Year': '', 'Vote Average': 'abc', 'Vote Count': '', Runtime: '',
    'Box Office Revenue': '', Budget: 'n/a', 'Popularity Score': '', 'Release Date': 'not a date',
  }));
  assert.deepEqual({ ...n }, {
    id: null, year: null, vote: null, voteCount: null, runtime: null,
    revenue: null, budget: null, popularity: null, releaseTime: null,
  });
});

test('movieNumbers: a missing column is unknown too', () => {
  assert.equal(movieNumbers(movie({})).runtime, null);
  assert.equal(movieNumbers(movie({})).year, null);
});

test('movieNumbers: zero and negatives follow the unknown-value rules', () => {
  const n = movieNumbers(movie({
    'Vote Average': '0', 'Vote Count': '0', Runtime: '0', 'Box Office Revenue': '0', Budget: '-5',
    'Popularity Score': '0', 'Release Date': '1970-01-01',
  }));
  assert.equal(n.vote, null, 'vote 0 = unrated');
  assert.equal(n.voteCount, 0, 'a count of 0 is a real count');
  assert.equal(n.runtime, null, 'runtime 0 = unknown');
  assert.equal(n.revenue, null, 'revenue 0 = unknown');
  assert.equal(n.budget, null, 'negative budget = unknown');
  assert.equal(n.popularity, 0, 'popularity 0 is a value');
  assert.equal(n.releaseTime, 0, '1970-01-01 is a real date');
});

test('movieNumbers: values are parsed as the views read them', () => {
  const n = movieNumbers(movie({
    'Movie ID': '27205', 'Release Year': '2010', 'Vote Average': '7.125', 'Vote Count': '1543', Runtime: '148',
    'Box Office Revenue': '$1,234,567', Budget: '160000000', 'Popularity Score': '83.95',
    'Release Date': '2010-07-16',
  }));
  assert.deepEqual({ ...n }, {
    id: 27205, year: 2010, vote: 7.125, voteCount: 1543, runtime: 148,
    revenue: 1234567, budget: 160000000, popularity: 83.95, releaseTime: Date.parse('2010-07-16'),
  });
});

test('movieNumbers: a fractional runtime is floored to whole minutes', () => {
  // So the '< 60 min' bucket (counts 59.5) and its drill-down runtime=0-59 (inclusive) agree.
  assert.equal(movieNumbers(movie({ Runtime: '59.5' })).runtime, 59);
  assert.equal(movieNumbers(movie({ Runtime: '0.5' })).runtime, null, 'under a minute = unknown');
});

test('movieNumbers: cached per row object; a new object is parsed again', () => {
  const row = movie({ Runtime: '100' });
  assert.equal(movieNumbers(row), movieNumbers(row));
  assert.ok(Object.isFrozen(movieNumbers(row)));
  const replaced = movie({ Runtime: '120' });
  assert.notEqual(movieNumbers(replaced), movieNumbers(row));
  assert.equal(movieNumbers(replaced).runtime, 120);
});

test('parseVote / parseRevenue keep their rules', () => {
  assert.equal(parseVote('0'), null);
  assert.equal(parseVote('6.5'), 6.5);
  assert.equal(parseRevenue(''), 0);
  assert.equal(parseRevenue('$1,000'), 1000);
  assert.equal(parseRevenue('abc'), 0);
});
