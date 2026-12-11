import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseTmdbLink } from '../../src/utils/tmdbLink';

test('TMDB movie addresses give the TMDB id', () => {
  for (const link of [
    'https://www.themoviedb.org/movie/603-the-matrix',
    'https://www.themoviedb.org/movie/603',
    'https://www.themoviedb.org/movie/603-the-matrix?language=en-US#cast',
    'http://themoviedb.org/movie/603/',
    'www.themoviedb.org/movie/603-the-matrix',
    '  https://www.themoviedb.org/en/movie/603  ',
  ]) assert.deepEqual(parseTmdbLink(link), { tmdbId: '603' }, link);
});

test('IMDb addresses and bare ids give the IMDb id', () => {
  for (const link of [
    'tt0133093',
    'https://www.imdb.com/title/tt0133093/',
    'https://m.imdb.com/title/tt0133093/?ref_=nv',
    'imdb.com/title/tt0133093',
    'https://www.imdb.com/de/title/tt0133093/',
  ]) assert.deepEqual(parseTmdbLink(link), { imdbId: 'tt0133093' }, link);
});

test('titles, numbers and other addresses are title searches', () => {
  for (const text of [
    '1917', '603', 'The Matrix', 'tt12', 'tt0133093 extra', '',
    'https://www.themoviedb.org/tv/1399', 'https://www.themoviedb.org/person/287',
    'https://www.imdb.com/name/nm0000206/', 'https://example.com/movie/603', 'https://themoviedb.org.evil.com/movie/603',
    'javascript:alert(1)',
  ]) assert.equal(parseTmdbLink(text), null, text);
});
