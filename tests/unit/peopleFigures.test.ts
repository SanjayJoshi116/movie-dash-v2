import { test } from 'node:test';
import assert from 'node:assert/strict';
import { peopleFigures } from '../../src/utils/peopleFigures';
import { movie } from './fixtures';

// Ten well-voted films by two steady directors, so the 50-vote rule applies (10+ qualifying films).
const wellVoted = Array.from({ length: 10 }, (_, i) => movie({
  'Movie ID': String(i + 1), Director: i < 5 ? 'Steady A' : 'Steady B',
  'Actors/Actresses': 'Lead One, Lead Two', 'Vote Average': i < 5 ? '8.0' : '7.0', 'Vote Count': '5000',
}));
const oneVote = [11, 12].map((id) => movie({
  'Movie ID': String(id), Director: 'One Vote', 'Actors/Actresses': 'Fan Favourite', 'Vote Average': '10.0', 'Vote Count': '1',
}));

test('a director whose films have one vote each is left out when the vote rule applies', () => {
  const f = peopleFigures([...wellVoted, ...oneVote]);
  assert.deepEqual(f.ratedDirectors.labels, ['Steady A', 'Steady B']);
  assert.deepEqual(f.ratedDirectors.values, [8, 7]);
  assert.deepEqual(f.ratedDirectors.counts, [5, 5]);
  assert.ok(!f.ratedActors.labels.includes('Fan Favourite'));
  assert.deepEqual(f.ratedDirectors.coverage, { known: 10, total: 12, what: 'rated, with 50+ votes' });
});

test('in a small catalogue the vote rule is dropped and the coverage says "rated"', () => {
  const f = peopleFigures([...wellVoted.slice(0, 4), ...oneVote]);
  assert.equal(f.ratedDirectors.labels[0], 'One Vote');
  assert.equal(f.ratedDirectors.coverage, null);
});

test('unrated films neither lower an average nor count toward the 2-film minimum', () => {
  const f = peopleFigures([
    movie({ 'Movie ID': '1', Director: 'Mixed', 'Vote Average': '8.0' }),
    movie({ 'Movie ID': '2', Director: 'Mixed', 'Vote Average': '0' }),
    movie({ 'Movie ID': '3', Director: 'Two', 'Vote Average': '6.0' }),
    movie({ 'Movie ID': '4', Director: 'Two', 'Vote Average': '7.0' }),
  ]);
  assert.deepEqual(f.ratedDirectors.labels, ['Two']);
  assert.deepEqual(f.ratedDirectors.values, [6.5]);
  assert.deepEqual(f.ratedDirectors.coverage, { known: 3, total: 4, what: 'rated' });
});

test('count rankings and the company breakdown', () => {
  const f = peopleFigures([
    movie({ Director: 'A', 'Actors/Actresses': 'X, Y', 'Production Company': 'S1, S2' }),
    movie({ Director: 'A', 'Actors/Actresses': 'X', 'Production Company': 'S1' }),
  ]);
  assert.deepEqual(f.topDirectors.labels, ['A']);
  assert.deepEqual(f.topActors.labels, ['X', 'Y']);
  assert.deepEqual(f.topActors.values, [2, 1]);
  assert.deepEqual(f.companies.labels, ['S1', 'S2']);
  assert.deepEqual(f.companies.values, [2, 1]);
  assert.equal(f.companies.coverage, null, 'every film names a company');
});

// spec: analytics-drilldown | Films with no director
test('films with no director are left out of Top Directors, with a coverage line (B304)', () => {
  const f = peopleFigures([
    movie({ 'Movie ID': '1', Director: '' }),
    movie({ 'Movie ID': '2', Director: '  ' }),
    movie({ 'Movie ID': '3', Director: '' }),
    movie({ 'Movie ID': '4', Director: 'Named', 'Production Company': '' }),
  ]);
  assert.deepEqual(f.topDirectors.labels, ['Named']);
  assert.deepEqual(f.topDirectors.coverage, { known: 1, total: 4, what: 'with a known director' });
  assert.deepEqual(f.companies.labels, []);
  assert.deepEqual(f.companies.coverage, { known: 0, total: 4, what: 'with a known production company' });
});

test('companies: the 15 with the most films, no "Other" (B305)', () => {
  const f = peopleFigures(Array.from({ length: 20 }, (_, i) => movie({ 'Movie ID': String(i), 'Production Company': `Co ${i}, Big` })));
  assert.equal(f.companies.labels.length, 15);
  assert.equal(f.companies.labels[0], 'Big');
  assert.equal(f.companies.values[0], 20);
  assert.ok(!f.companies.labels.includes('Other'));
});

test('director × actor pairs: 2+ films together, no self-pairs, most films first', () => {
  const f = peopleFigures([
    movie({ Director: 'Rohit Shetty', 'Actors/Actresses': 'Ajay Devgn, Kajol' }),
    movie({ Director: 'Rohit Shetty', 'Actors/Actresses': 'Ajay Devgn, Ajay Devgn' }),
    movie({ Director: 'Rohit Shetty', 'Actors/Actresses': 'Ajay Devgn, Kajol' }),
    movie({ Director: 'V. Ravichandran', 'Actors/Actresses': 'V. Ravichandran, Lead' }),
    movie({ Director: 'V. Ravichandran', 'Actors/Actresses': 'V. Ravichandran, Lead' }),
    movie({ Director: 'Once', 'Actors/Actresses': 'Only Once' }),
    movie({ Director: '', 'Actors/Actresses': 'No Director' }),
    movie({ Director: '', 'Actors/Actresses': 'No Director' }),
  ]);
  assert.deepEqual(f.pairs.labels, ['Rohit Shetty × Ajay Devgn', 'Rohit Shetty × Kajol', 'V. Ravichandran × Lead']);
  assert.deepEqual(f.pairs.values, [3, 2, 2]);
  assert.deepEqual(f.pairs.directors, ['Rohit Shetty', 'Rohit Shetty', 'V. Ravichandran']);
  assert.deepEqual(f.pairs.actors, ['Ajay Devgn', 'Kajol', 'Lead']);
});
