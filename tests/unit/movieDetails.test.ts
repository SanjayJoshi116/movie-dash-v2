import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Movie } from '../../src/types/movie';
import { formatMoney, movieDetails, movieLinks, type DetailSection } from '../../src/utils/movieDetails';
import { formatRevenue } from '../../src/utils/statsHelpers';
import { movie as baseMovie } from './fixtures';

// A row with extra (untyped) columns, as the server serves an imported or hand-edited file.
const movie = (fields: Partial<Movie> = {}, extra: Record<string, unknown> = {}): Movie =>
  ({ ...baseMovie(fields), ...extra }) as Movie;

const section = (sections: DetailSection[], key: DetailSection['key']) => sections.find((s) => s.key === key);
const labels = (sections: DetailSection[], key: DetailSection['key']) => section(sections, key)?.items.map((i) => i.label) ?? [];
const item = (sections: DetailSection[], label: string) => sections.flatMap((s) => s.items).find((i) => i.label === label);

test('a bare row shows only the numbers section, with unknown money', () => {
  const sections = movieDetails(movie());
  assert.deepEqual(sections.map((s) => s.key), ['numbers']);
  assert.equal(item(sections, 'Box Office Revenue')?.text, 'Unknown');
  assert.equal(item(sections, 'Budget')?.text, 'Unknown');
  assert.equal(item(sections, 'Movie ID')?.text, '1');
});

test('an imported row fills every section in order', () => {
  const sections = movieDetails(movie(
    { Name: 'Inception', Director: 'Christopher Nolan', 'Actors/Actresses': 'Leonardo DiCaprio, Elliot Page', Genres: 'Action, Science Fiction',
      'Production Company': 'Syncopy', 'Production Country': 'United Kingdom, United States of America',
      'Box Office Revenue': '839030630', Budget: '160000000' },
    { Tagline: 'Your mind is the scene of the crime.', Overview: 'Cobb steals secrets.', 'Original Title': 'Inception',
      Collection: '', Writer: 'Christopher Nolan', 'Music Director': 'Hans Zimmer', 'Keywords/Tags': 'heist, dream, ',
      Certification: 'UA (IN)', 'Spoken Languages': 'English, Japanese', 'Streaming (IN)': 'Netflix', 'Date Added': '2026-12-10 14:05' },
  ));
  assert.deepEqual(sections.map((s) => s.key), ['story', 'people', 'facts', 'numbers']);
  // Original Title equals the name and Collection is blank: both left out.
  assert.deepEqual(labels(sections, 'story'), ['Tagline', 'Overview']);
  assert.equal(item(sections, 'Overview')?.long, true);
  assert.deepEqual(labels(sections, 'people'), ['Director', 'Writer', 'Music', 'Cast']);
  assert.deepEqual(labels(sections, 'facts'),
    ['Genres', 'Keywords', 'Certification', 'Spoken Languages', 'Production Company', 'Country', 'Streaming (IN)', 'Added']);
  assert.deepEqual(item(sections, 'Keywords')?.tags, ['heist', 'dream']);
  assert.deepEqual(item(sections, 'Genres')?.tags, ['Action', 'Science Fiction']);
  assert.equal(item(sections, 'Added')?.text, '10-12-2026');
  assert.equal(item(sections, 'Box Office Revenue')?.text, formatRevenue(839030630));
  assert.equal(item(sections, 'Budget')?.text, formatRevenue(160000000));
});

test('original title is shown only when it differs from the name', () => {
  const differs = movieDetails(movie({ Name: 'Amélie' }, { 'Original Title': "Le Fabuleux Destin d'Amélie Poulain" }));
  assert.equal(item(differs, 'Original Title')?.text, "Le Fabuleux Destin d'Amélie Poulain");
  const same = movieDetails(movie({ Name: 'Heat' }, { 'Original Title': ' Heat ' }));
  assert.equal(item(same, 'Original Title'), undefined);
});

test('money: zero, negative and unparseable are unknown, never $0', () => {
  for (const raw of ['0', '-5', 'abc', '']) {
    assert.equal(item(movieDetails(movie({ 'Box Office Revenue': raw })), 'Box Office Revenue')?.text, 'Unknown', raw);
  }
  assert.equal(formatMoney(null), 'Unknown');
  assert.equal(formatMoney(63000000), formatRevenue(63000000));
});

test('other fields: unknown non-blank columns in key order, known and blank ones skipped', () => {
  const sections = movieDetails(movie({}, { Notes: ' Watched twice ', Mood: '', 'Date Added': '2026-01-01 10:00', Overview: 'x', Score: 7, '': 'header-less' }));
  assert.deepEqual(section(sections, 'other')?.items, [{ label: 'Notes', text: 'Watched twice' }]);
});

test('links: allow-listed and rebuilt from their parts', () => {
  assert.deepEqual(
    movieLinks(movie({ 'Movie ID': '603' }, { 'IMDb ID': 'tt0133093', 'Trailer URL': 'https://www.youtube.com/watch?v=vKQi3bBA1y8' })),
    { tmdb: 'https://www.themoviedb.org/movie/603', imdb: 'https://www.imdb.com/title/tt0133093/', trailer: 'https://www.youtube.com/watch?v=vKQi3bBA1y8' },
  );
});

test('links: anything off the patterns gives no link', () => {
  const bad = [
    'javascript:alert(1)', 'https://example.com/watch?v=abc', 'http://www.youtube.com/watch?v=abc',
    'https://www.youtube.com/embed/abc', 'https://www.youtube.com/watch?v=a"b', 'https://www.youtube.com/watch', 'not a url',
  ];
  for (const trailer of bad) assert.equal(movieLinks(movie({}, { 'Trailer URL': trailer })).trailer, undefined, trailer);
  for (const imdb of ['0133093', 'tt', 'tt01x', 'javascript:tt1']) assert.equal(movieLinks(movie({}, { 'IMDb ID': imdb })).imdb, undefined, imdb);
  for (const id of ['abc', '0', '-1', '1.5', '']) assert.equal(movieLinks(movie({ 'Movie ID': id })).tmdb, undefined, id);
});

test('filterable fields carry their facet and the values the filter reads', () => {
  const sections = movieDetails(movie({
    Director: 'Christopher Nolan', 'Actors/Actresses': 'A, B', Genres: 'Drama', 'Production Company': 'Syncopy',
    'Production Country': 'United Kingdom, United States of America',
  }, { 'Keywords/Tags': 'heist' }));
  assert.deepEqual(item(sections, 'Director'), { label: 'Director', tags: ['Christopher Nolan'], facet: 'directors' });
  assert.deepEqual(item(sections, 'Cast'), { label: 'Cast', tags: ['A', 'B'], facet: 'actors' });
  assert.equal(item(sections, 'Genres')?.facet, 'genres');
  assert.equal(item(sections, 'Keywords')?.facet, 'keywords');
  assert.equal(item(sections, 'Production Company')?.facet, 'companies');
  assert.deepEqual(item(sections, 'Country')?.tags, ['United Kingdom', 'United States of America']);
  // Writer has no Movies filter: plain text.
  assert.equal(item(movieDetails(movie({}, { Writer: 'W' })), 'Writer')?.facet, undefined);
});
