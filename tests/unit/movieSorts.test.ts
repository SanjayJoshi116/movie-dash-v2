import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Movie } from '../../src/types/movie';
import { MOVIE_SORTS, SORT_FIELDS, compareMovies, sortMoviesBy, type SortField } from '../../src/utils/movieSorts';
import { sortFromParam, sortToParam } from '../../src/utils/sortFields';
import { movie as baseMovie } from './fixtures';

let nextId = 1;
const movie = (fields: Partial<Movie>): Movie => baseMovie({ 'Movie ID': String(nextId++), ...fields });
const names = (movies: Movie[]) => movies.map((m) => m.Name);

// For every field: two known values (low, high) and one unknown, as the catalogue stores them.
const CASES: Record<SortField, [Partial<Movie>, Partial<Movie>, Partial<Movie>]> = {
  id: [{ 'Movie ID': '5' }, { 'Movie ID': '50' }, { 'Movie ID': 'x' }],
  name: [{ Name: 'Alpha' }, { Name: 'beta' }, { Name: '  ' }],
  language: [{ Language: 'en' }, { Language: 'de' }, { Language: '' }], // English < German by name
  runtime: [{ Runtime: '90' }, { Runtime: '120' }, { Runtime: '0' }],
  year: [{ 'Release Year': '1990' }, { 'Release Year': '2010' }, { 'Release Year': '' }],
  genres: [{ Genres: 'Action' }, { Genres: 'Drama' }, { Genres: '' }],
  director: [{ Director: 'Ang Lee' }, { Director: 'Zhang Yimou' }, { Director: '' }],
  actors: [{ 'Actors/Actresses': 'Al Pacino' }, { 'Actors/Actresses': 'Tom Hanks' }, { 'Actors/Actresses': '' }],
  company: [{ 'Production Company': 'A24' }, { 'Production Company': 'Warner Bros.' }, { 'Production Company': '' }],
  country: [{ 'Production Country': 'France' }, { 'Production Country': 'Japan' }, { 'Production Country': '' }],
  vote: [{ 'Vote Average': '5.5' }, { 'Vote Average': '8.1' }, { 'Vote Average': '0' }],
  released: [{ 'Release Date': '1999-03-31' }, { 'Release Date': '2010-07-16' }, { 'Release Date': '' }],
};

test('every field: unknown last in both directions, known values in order', () => {
  assert.deepEqual(Object.keys(CASES).sort(), [...SORT_FIELDS].sort());
  for (const field of SORT_FIELDS) {
    const [lo, hi, unknown] = CASES[field];
    // Labels live beside the rows: the name field's own values are what is sorted.
    const label = new Map<Movie, string>();
    const row = (name: string, fields: Partial<Movie>) => {
      const m = movie(fields);
      label.set(m, name);
      return m;
    };
    const rows = [row('U', unknown), row('H', hi), row('L', lo)];
    const order = (dir: 'asc' | 'desc') => sortMoviesBy(rows, { field, dir }).map((m) => label.get(m));
    assert.deepEqual(order('asc'), ['L', 'H', 'U'], `${field} asc`);
    assert.deepEqual(order('desc'), ['H', 'L', 'U'], `${field} desc`);
  }
});

test('ties and unknowns keep their catalogue order', () => {
  const rows = [movie({ Name: 'A', 'Vote Average': '7' }), movie({ Name: 'B', 'Vote Average': '0' }), movie({ Name: 'C', 'Vote Average': '7' }), movie({ Name: 'D', 'Vote Average': '' })];
  assert.deepEqual(names(sortMoviesBy(rows, { field: 'vote', dir: 'desc' })), ['A', 'C', 'B', 'D']);
  assert.deepEqual(names(sortMoviesBy(rows, { field: 'vote', dir: 'asc' })), ['A', 'C', 'B', 'D']);
});

test('names: numbers by value, case and accents ignored, articles kept', () => {
  const rows = ['Saw 10', 'saw 2', 'The Abyss', 'Élite', 'Eden'].map((Name) => movie({ Name }));
  assert.deepEqual(names(sortMoviesBy(rows, { field: 'name', dir: 'asc' })), ['Eden', 'Élite', 'saw 2', 'Saw 10', 'The Abyss']);
});

test('no sort returns the same array; a sort returns a copy', () => {
  const rows = [movie({ Name: 'B' }), movie({ Name: 'A' })];
  assert.equal(sortMoviesBy(rows, null), rows);
  const sorted = sortMoviesBy(rows, { field: 'name', dir: 'asc' });
  assert.notEqual(sorted, rows);
  assert.deepEqual(names(rows), ['B', 'A']);
});

test('compareMovies is a plain comparator', () => {
  const a = movie({ Runtime: '90' });
  const b = movie({ Runtime: '' });
  assert.equal(compareMovies('runtime', 'asc')(a, b), -1);
  assert.equal(compareMovies('runtime', 'desc')(a, b), -1);
  assert.equal(compareMovies('runtime', 'desc')(b, b), 0);
});

test('every field has a label and a first direction', () => {
  for (const field of SORT_FIELDS) {
    assert.ok(MOVIE_SORTS[field].label);
    assert.ok(['asc', 'desc'].includes(MOVIE_SORTS[field].firstDir));
  }
});

test('address form round-trips; anything else is no sort', () => {
  for (const field of SORT_FIELDS) {
    for (const dir of ['asc', 'desc'] as const) assert.deepEqual(sortFromParam(sortToParam({ field, dir })), { field, dir });
  }
  for (const bad of [null, '', 'banana', 'vote', 'vote-up', 'Vote-desc', 'bogus-asc', 'vote-desc-x']) {
    assert.equal(sortFromParam(bad), null, String(bad));
  }
});
