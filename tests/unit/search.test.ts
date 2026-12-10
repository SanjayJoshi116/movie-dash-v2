import { test } from 'node:test';
import assert from 'node:assert/strict';
import { foldForSearch, matchesSearch, searchTokens } from '../../src/utils/search';

test('foldForSearch: strips accents and case', () => {
  assert.equal(foldForSearch('Amélie'), 'amelie');
  assert.equal(foldForSearch('Ñandú São Paulo'), 'nandu sao paulo');
});

test('foldForSearch: letters without a decomposition are kept', () => {
  assert.equal(foldForSearch('Søren Straße'), 'søren straße');
});

test('matchesSearch: accent-insensitive both ways', () => {
  assert.equal(matchesSearch({ Name: 'Amélie' }, 'amelie'), true);
  assert.equal(matchesSearch({ Name: 'Amelie' }, 'Amélie'), true);
  assert.equal(matchesSearch({ Director: 'Jean-Pierre Jeunet' }, 'jeunét'), true);
});

test('matchesSearch: trims, blank matches everything, misses stay misses', () => {
  assert.equal(matchesSearch({ Name: 'Heat' }, '  heat '), true);
  assert.equal(matchesSearch({ Name: 'Heat' }, '   '), true);
  assert.equal(matchesSearch({ Name: 'Heat' }, 'cold'), false);
});

test('matchesSearch: language display name, accent-folded', () => {
  assert.equal(matchesSearch({ Language: 'fr' }, 'french'), true);
  assert.equal(matchesSearch({ Language: 'fr' }, 'Frénch'), true);
  assert.equal(matchesSearch({ Language: 'gn' }, 'guarani'), true); // the name is "Guaraní"
});

test('searchTokens: words, quoted phrases, unpaired quotes, blanks', () => {
  assert.deepEqual(searchTokens('  Nolan   2010 '), ['nolan', '2010']);
  assert.deepEqual(searchTokens('nolan "The  Dark" 2008'), ['nolan', 'the dark', '2008']);
  assert.deepEqual(searchTokens('"nolan 2010'), ['nolan', '2010']);
  assert.deepEqual(searchTokens('a "b c" "d'), ['a', 'b c', 'd']);
  assert.deepEqual(searchTokens('Amélie'), ['amelie']);
  for (const blank of ['', '   ', '""', '" "', '"']) assert.deepEqual(searchTokens(blank), [], JSON.stringify(blank));
});

const INCEPTION = { Name: 'Inception', Director: 'Christopher Nolan', 'Release Year': '2010', Genres: 'Action, Science Fiction' };
const DARK_KNIGHT = { Name: 'The Dark Knight', Director: 'Christopher Nolan', 'Release Year': '2008' };

test('matchesSearch: every word must match, in any field and any order', () => {
  assert.equal(matchesSearch(INCEPTION, 'nolan 2010'), true);
  assert.equal(matchesSearch(INCEPTION, '2010 nolan'), true);
  assert.equal(matchesSearch(DARK_KNIGHT, 'nolan 2010'), false);
  assert.equal(matchesSearch(INCEPTION, 'nolan 2010 comedy'), false);
});

test('matchesSearch: each word may be part of a longer word', () => {
  assert.equal(matchesSearch(INCEPTION, 'nol incep'), true);
  assert.equal(matchesSearch(INCEPTION, 'scien'), true);
});

test('matchesSearch: a quoted phrase must be inside one field', () => {
  assert.equal(matchesSearch({ Name: 'Star Wars' }, '"star wars"'), true);
  assert.equal(matchesSearch({ Name: 'A Star Is Born', Genres: 'Wars' }, '"star wars"'), false);
  assert.equal(matchesSearch({ Name: 'A Star Is Born', Genres: 'Wars' }, 'star wars'), true);
});

test('matchesSearch: only quotes or spaces is no search', () => {
  assert.equal(matchesSearch({ Name: 'Heat' }, '""'), true);
  assert.equal(matchesSearch({ Name: 'Heat' }, '"'), true);
});

test('searchTokens: typographic double quotes make a phrase; apostrophes stay text', () => {
  assert.deepEqual(searchTokens('“the dark” knight'), ['the dark', 'knight']);
  assert.deepEqual(searchTokens('„the dark‟'), ['the dark']);
  assert.deepEqual(searchTokens('schindler’s'), ['schindler’s']);
});

test('searchTokens: runs of whitespace inside a phrase match as one space', () => {
  assert.deepEqual(searchTokens('"the   dark\tknight"'), ['the dark knight']);
  assert.equal(matchesSearch({ Name: 'The Dark Knight' }, '"the  dark"'), true);
});
