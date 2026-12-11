import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boxOfficeFigures, BUDGET_GUIDES_NOTE, MIN_BUDGET_FOR_ROI } from '../../src/utils/boxOfficeFigures';
import { CATEGORY_MINIMUM_NOTE } from '../../src/utils/statsHelpers';
import { movie } from './fixtures';
import type { Movie } from '../../src/types/movie';

const rows: Movie[] = [
  movie({ Name: 'Hit', 'Box Office Revenue': '900000000', Budget: '100000000' }),
  movie({ Name: 'Flop', 'Box Office Revenue': '10000000', Budget: '50000000' }),
  movie({ Name: 'Tiny', 'Box Office Revenue': '5000000', Budget: '10000' }),
  movie({ Name: 'No money', 'Box Office Revenue': '0', Budget: '' }),
];

test('top lists keep only known values, largest first, with their coverage', () => {
  const f = boxOfficeFigures(rows);
  assert.deepEqual(f.topGross.labels, ['Hit', 'Flop', 'Tiny']);
  assert.deepEqual(f.topGross.coverage, { known: 3, total: 4, what: 'with known revenue' });
  assert.deepEqual(f.topBudget.labels, ['Hit', 'Flop', 'Tiny']);
  assert.deepEqual(f.topProfit.values, [800000000, 4990000, -40000000]);
  assert.deepEqual(f.topProfit.coverage, { known: 3, total: 4, what: 'with known revenue and budget' });
});

test(`ROI ranks only budgets of $${MIN_BUDGET_FOR_ROI / 1000}K or more`, () => {
  const f = boxOfficeFigures(rows);
  assert.deepEqual(f.topRoi.labels, ['Hit', 'Flop']);
  assert.deepEqual(f.topRoi.values, [9, 0.2]);
  assert.equal(f.topRoi.coverage?.known, 2);
});

test('genre revenue: small genres left out with the note, counts beside the averages', () => {
  const genre = (g: string, n: number, revenue: string) =>
    Array.from({ length: n }, () => movie({ Genres: g, 'Box Office Revenue': revenue }));
  const f = boxOfficeFigures([
    ...genre('Action', 5, '300'), ...genre('Drama', 5, '100'), ...genre('Comedy', 5, '200'),
    ...genre('Western', 2, '900'), movie({ Genres: 'Drama', 'Box Office Revenue': '0' }),
  ]);
  assert.deepEqual(f.genreRevenue.labels, ['Action', 'Comedy', 'Drama']);
  assert.deepEqual(f.genreRevenue.counts, [5, 5, 5]);
  assert.equal(f.genreRevenue.coverage?.note, CATEGORY_MINIMUM_NOTE);
  assert.equal(f.genreRevenue.coverage?.known, 17);
});

test('film charts carry the film behind each bar, also when two films share a name', () => {
  const first = movie({ 'Movie ID': '1', Name: 'Hamlet', 'Box Office Revenue': '100', Budget: '' });
  const second = movie({ 'Movie ID': '2', Name: 'Hamlet', 'Box Office Revenue': '900', Budget: '' });
  const f = boxOfficeFigures([first, second]);
  assert.deepEqual(f.topGross.labels, ['Hamlet', 'Hamlet']);
  assert.equal(f.topGross.films?.[0], second);
  assert.equal(f.topGross.films?.[1], first);
});

test('flops: losses only, largest first, budgets under $100K left out', () => {
  const f = boxOfficeFigures([
    movie({ Name: 'Small Loss', 'Box Office Revenue': '900000', Budget: '1000000' }),
    movie({ Name: 'Big Loss', 'Box Office Revenue': '1000000', Budget: '90000000' }),
    movie({ Name: 'Tiny Budget Loss', 'Box Office Revenue': '1000', Budget: '50000' }),
    movie({ Name: 'Profit', 'Box Office Revenue': '9000000', Budget: '1000000' }),
  ]);
  assert.deepEqual(f.flops.labels, ['Big Loss', 'Small Loss']);
  assert.deepEqual(f.flops.values, [-89000000, -100000]);
  assert.equal(f.flops.films?.[0].Name, 'Big Loss');
});

test('flops: empty when no film lost money', () => {
  assert.deepEqual(boxOfficeFigures(rows.slice(0, 1)).flops.labels, []);
});

test('budget vs revenue: one point per film with both known, the guides named in the coverage note', () => {
  const f = boxOfficeFigures(rows);
  assert.deepEqual(f.budgetRevenue.points.map((p) => p.name), ['Hit', 'Flop', 'Tiny']);
  assert.deepEqual(f.budgetRevenue.points[0], { name: 'Hit', x: 100000000, y: 900000000 });
  assert.equal(f.budgetRevenue.films[2], rows[2]);
  assert.equal(f.budgetRevenue.coverage?.note, BUDGET_GUIDES_NOTE);
});

test('revenue by genre is the median, with the mean beside it', () => {
  const genre = (revenues: number[]) => revenues.map((r) => movie({ Genres: 'Drama', 'Box Office Revenue': String(r) }));
  const f = boxOfficeFigures(genre([10_000_000, 20_000_000, 30_000_000, 2_000_000_000]));
  assert.deepEqual(f.genreRevenue.values, [25_000_000]);
  assert.deepEqual(f.genreRevenue.means, [515_000_000]);
});
