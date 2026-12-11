import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  coverage, coverageText, medianBy, qualifyingCategories, splitNames, CATEGORY_MINIMUM_NOTE, MIN_CATEGORY_FILMS,
} from '../../src/utils/statsHelpers';
import { movie } from './fixtures';

const rows = [movie({ 'Box Office Revenue': '100' }), movie({ 'Box Office Revenue': '' }), movie({ 'Box Office Revenue': '5' })];
const hasRevenue = (m: (typeof rows)[number]) => m['Box Office Revenue'] !== '';

test('coverage counts the kept movies out of the scope', () => {
  assert.deepEqual(coverage(rows, hasRevenue, 'with known revenue'), { known: 2, total: 3, what: 'with known revenue' });
});

test('coverage is null when nothing is left out and there is no note', () => {
  assert.equal(coverage(rows, () => true, 'rated'), null);
});

test('coverage keeps a note even when nothing is left out', () => {
  assert.deepEqual(coverage(rows, () => true, 'rated', 'Note.'), { known: 3, total: 3, what: 'rated', note: 'Note.' });
});

test('coverageText: grouped numbers, then the note as a second sentence', () => {
  assert.equal(coverageText({ known: 919, total: 1989, what: 'with known revenue' }), 'Based on 919 of 1,989 movies with known revenue');
  assert.equal(
    coverageText({ known: 1685, total: 1989, what: 'rated', note: CATEGORY_MINIMUM_NOTE }),
    `Based on 1,685 of 1,989 movies rated. ${CATEGORY_MINIMUM_NOTE}`,
  );
  assert.equal(coverageText({ known: 5, total: 5, what: 'rated', note: CATEGORY_MINIMUM_NOTE }), CATEGORY_MINIMUM_NOTE);
});

const avg = (count: number) => ({ avg: 7, count });

test('qualifyingCategories drops small categories when 3 or more reach the minimum', () => {
  const r = qualifyingCategories({ Drama: avg(662), Action: avg(786), Comedy: avg(550), Western: avg(3) });
  assert.deepEqual(Object.keys(r.avgs), ['Drama', 'Action', 'Comedy']);
  assert.equal(r.minimumApplied, true);
  assert.equal(r.dropped, 1);
});

test('qualifyingCategories keeps everything when fewer than 3 reach the minimum', () => {
  const input = { Drama: avg(MIN_CATEGORY_FILMS), Action: avg(MIN_CATEGORY_FILMS), Western: avg(1) };
  const r = qualifyingCategories(input);
  assert.deepEqual(r.avgs, input);
  assert.equal(r.minimumApplied, false);
  assert.equal(r.dropped, 0);
});

test('qualifyingCategories: exactly the minimum counts', () => {
  const r = qualifyingCategories({ A: avg(5), B: avg(5), C: avg(5), D: avg(4) });
  assert.deepEqual(Object.keys(r.avgs), ['A', 'B', 'C']);
});

test('medianBy: odd and even counts, unknowns skipped, mean beside it', () => {
  const rows = [10, 20, 30, 2000].map((r) => movie({ Genres: 'Drama', 'Box Office Revenue': String(r * 1_000_000) }));
  rows.push(movie({ Genres: 'Drama, Comedy', 'Box Office Revenue': '' }), movie({ Genres: 'Comedy', 'Box Office Revenue': '7' }));
  const byGenre = medianBy(rows, (m) => splitNames(m.Genres), (m) => (m['Box Office Revenue'] ? Number(m['Box Office Revenue']) : null));
  assert.deepEqual(byGenre.Drama, { median: 25_000_000, mean: 515_000_000, count: 4 });
  assert.deepEqual(byGenre.Comedy, { median: 7, mean: 7, count: 1 });
});
