import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Movie } from '../../src/types/movie';
import { addedDate, computeDashboard, formatVoteCount, lastAdded, pickToWatch, TREND_YEARS } from '../../src/utils/dashboardData';
import { isReleased } from '../../src/utils/movieNumbers';
import { movie as baseMovie } from './fixtures';

// Unique ids: the random pick tells films apart by id.
let nextId = 1;
const movie = (fields: Partial<Movie>): Movie => baseMovie({ 'Movie ID': String(nextId++), ...fields });
const pickPool = (movies: Movie[]) => computeDashboard(movies, TODAY).watchPool;

// Local 10 December 2026, midday: the cut-off is the local date, whatever the time.
const TODAY = new Date(2026, 11, 10, 12, 0);

test('empty catalogue: zero totals, unknown averages, no highlights, no trend', () => {
  const d = computeDashboard([], TODAY);
  assert.deepEqual(d.stats, { totalMovies: 0, avgRating: null, avgRuntime: null, totalRevenue: 0 });
  assert.deepEqual(d.highlights, { topRated: null, mostVoted: null, newest: null });
  assert.deepEqual(d.trend, { years: [], counts: [] });
  assert.deepEqual(d.recent, []);
});

test('unknown values never count: revenue ≤ 0, vote 0, runtime 0', () => {
  const d = computeDashboard([
    movie({ 'Box Office Revenue': '-1000000', 'Vote Average': '0', Runtime: '0' }),
    movie({ 'Box Office Revenue': '250000000', 'Vote Average': '8', Runtime: '100' }),
    movie({ 'Box Office Revenue': '', 'Vote Average': '6', Runtime: '121' }),
  ], TODAY);
  assert.equal(d.stats.totalMovies, 3);
  assert.equal(d.stats.totalRevenue, 250000000);
  assert.equal(d.stats.avgRating, 7);
  assert.equal(d.stats.avgRuntime, 111);
});

test('Top Rated follows ratingPool: below the cutoff the whole catalogue qualifies', () => {
  const best = movie({ Name: 'Best', 'Vote Average': '9', 'Vote Count': '3' });
  const d = computeDashboard([movie({ 'Vote Average': '7', 'Vote Count': '5000' }), best], TODAY);
  assert.equal(d.highlights.topRated, best);
});

test('Most Voted: the highest vote count, not the highest popularity', () => {
  const trendy = movie({ Name: 'Trendy', 'Popularity Score': '1009.5', 'Vote Count': '2000' });
  const classic = movie({ Name: 'Classic', 'Popularity Score': '30.1', 'Vote Count': '36110' });
  assert.equal(computeDashboard([trendy, classic], TODAY).highlights.mostVoted, classic);
});

test('Most Voted: a tie keeps the earlier row; all-zero counts → none', () => {
  const first = movie({ 'Vote Count': '500' });
  const second = movie({ 'Vote Count': '500' });
  assert.equal(computeDashboard([first, second], TODAY).highlights.mostVoted, first);
  assert.equal(computeDashboard([movie({ 'Vote Count': '0' }), movie({ 'Vote Count': '' })], TODAY).highlights.mostVoted, null);
});

test('isReleased: today counts, tomorrow does not, undated counts', () => {
  assert.equal(isReleased(movie({ 'Release Date': '2026-12-10' }), TODAY), true);
  assert.equal(isReleased(movie({ 'Release Date': '2026-12-11' }), TODAY), false);
  assert.equal(isReleased(movie({ 'Release Date': '' }), TODAY), true);
  // Late in the local evening is still the same day.
  assert.equal(isReleased(movie({ 'Release Date': '2026-12-10' }), new Date(2026, 11, 10, 23, 59)), true);
});

test('future films never lead Newest/Recent but still count in the totals', () => {
  const lastMonth = movie({ Name: 'Last month', 'Release Date': '2026-11-10', 'Release Year': '2026' });
  const today = movie({ Name: 'Today', 'Release Date': '2026-12-10', 'Release Year': '2026' });
  const announced = movie({ Name: 'Announced', 'Release Date': '2027-05-01', 'Release Year': '2027' });
  const d = computeDashboard([lastMonth, announced, today], TODAY);
  assert.equal(d.stats.totalMovies, 3);
  assert.equal(d.highlights.newest, today);
  assert.deepEqual(d.recent, [today, lastMonth]);
});

test('recent: newest first, undated rows left out, at most five', () => {
  const rows = Array.from({ length: 7 }, (_, i) => movie({ 'Release Date': `201${i}-01-01` }));
  const d = computeDashboard([movie({ 'Release Date': '' }), ...rows], TODAY);
  assert.deepEqual(d.recent, rows.slice(2).reverse());
});

test('trend: ten continuous years ending at the latest year, gaps as 0', () => {
  const d = computeDashboard([movie({ 'Release Year': '2020' }), movie({ 'Release Year': '2020' }), movie({ 'Release Year': '2024' })], TODAY);
  assert.equal(d.trend.years.length, TREND_YEARS);
  assert.equal(d.trend.years[0], 2015);
  assert.equal(d.trend.years.at(-1), 2024);
  assert.equal(d.trend.counts[d.trend.years.indexOf(2020)], 2);
  assert.equal(d.trend.counts[d.trend.years.indexOf(2019)], 0);
});

test('trend: stops at the current year when later years exist', () => {
  const d = computeDashboard([movie({ 'Release Year': '2010' }), movie({ 'Release Year': '2028' })], TODAY);
  assert.equal(d.trend.years.at(-1), 2026);
  assert.equal(d.trend.years[0], 2017);
});

test('only future dates: no Newest, no Recent, trend ends this year with zeros', () => {
  const d = computeDashboard([movie({ 'Release Date': '2028-01-01', 'Release Year': '2028' })], TODAY);
  assert.equal(d.highlights.newest, null);
  assert.deepEqual(d.recent, []);
  assert.equal(d.trend.years.at(-1), 2026);
  assert.ok(d.trend.counts.every((c) => c === 0));
});

test('formatVoteCount: grouped digits, singular for one', () => {
  assert.equal(formatVoteCount(36110), '36,110 votes');
  assert.equal(formatVoteCount(1), '1 vote');
});

// ── Last Added and the random pick (dashboard-starting-points) ─────────────────

test('lastAdded: the last row, or null for an empty catalogue', () => {
  const rows = [movie({}), movie({}), movie({ Name: 'Newest addition' })];
  assert.equal(lastAdded(rows), rows[2]);
  assert.equal(lastAdded([]), null);
});

test('addedDate: the day of a Date Added value, else null', () => {
  const withAdded = (value: unknown) => ({ ...movie({}), 'Date Added': value }) as unknown as Movie;
  assert.equal(addedDate(withAdded('2026-12-10 14:05')), '10-12-2026');
  assert.equal(addedDate(withAdded('2026-12-10')), '10-12-2026');
  assert.equal(addedDate(withAdded('')), null);
  assert.equal(addedDate(withAdded('yesterday')), null);
  assert.equal(addedDate(withAdded('2026-12-10T14:05')), null);
  assert.equal(addedDate(withAdded(undefined)), null);
  assert.equal(addedDate(movie({})), null);
});

test('pickPool: rated 7+, released (undated allowed), within ratingPool', () => {
  const good = movie({ Name: 'Good', 'Vote Average': '7.5', 'Release Date': '2001-01-01' });
  const undated = movie({ Name: 'Undated', 'Vote Average': '8' });
  const exactlySeven = movie({ Name: 'Seven', 'Vote Average': '7' });
  const tooLow = movie({ 'Vote Average': '6.9' });
  const future = movie({ 'Vote Average': '9', 'Release Date': '2099-01-01' });
  const unrated = movie({ 'Vote Average': '0' });
  assert.deepEqual(pickPool([good, undated, exactlySeven, tooLow, future, unrated]), [good, undated, exactlySeven]);
});

test('pickPool: with enough well-voted films, a lightly voted 9 is left out (Top Rated rule)', () => {
  const voted = Array.from({ length: 10 }, () => movie({ 'Vote Average': '7.2', 'Vote Count': '500' }));
  const lucky = movie({ 'Vote Average': '9', 'Vote Count': '3' });
  assert.deepEqual(pickPool([...voted, lucky]), voted);
});

test('pickToWatch: seeded choice, empty pool → null', () => {
  const pool = [movie({ Name: 'A' }), movie({ Name: 'B' }), movie({ Name: 'C' })];
  assert.equal(pickToWatch(pool, () => 0), pool[0]);
  assert.equal(pickToWatch(pool, () => 0.99), pool[2]);
  assert.equal(pickToWatch(pool, () => 1), pool[2]);
  assert.equal(pickToWatch([], () => 0.5), null);
});

test('pickToWatch: the previous pick is skipped when another film qualifies', () => {
  const [a, b] = [movie({ Name: 'A' }), movie({ Name: 'B' })];
  for (const r of [0, 0.5, 0.99]) assert.equal(pickToWatch([a, b], () => r, a['Movie ID']), b);
  assert.equal(pickToWatch([a], () => 0.5, a['Movie ID']), a);
});
