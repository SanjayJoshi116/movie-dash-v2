import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  averagesBy,
  splitNames,
  topBy,
  topN,
  continuousYears,
  drillableLabelAt,
  groupByField,
  medianBy,
  parseVote,
  topNWithOther,
  VOTE_MAX,
  VOTE_STEP,
} from '../../src/utils/statsHelpers';
import { makeDoughnut } from '../../src/utils/chartData';
import { RATING_BUCKETS, bucketToRange, countIntoBuckets } from '../../src/utils/chartBuckets';
import { CHART_PALETTE, OTHER_COLOR } from '../../src/utils/chartTheme';
import type { Movie } from '../../src/types/movie';
import { movie } from './fixtures';


test('groupByField: multi-valued fields count once per listed value, blanks skipped', () => {
  const movies = [
    movie({ 'Production Country': 'United Kingdom, United States of America' }),
    movie({ 'Production Country': 'United States of America' }),
    movie({ 'Production Country': '' }),
    movie({ 'Production Country': 'France, ' }),
  ];
  assert.deepEqual(groupByField(movies, 'Production Country'), {
    'United Kingdom': 1,
    'United States of America': 2,
    France: 1,
  });
});

test('groupByField: single-valued blank becomes "Unknown"', () => {
  const movies = [movie({ Director: 'A' }), movie({ Director: 'A' }), movie({ Director: '' })];
  assert.deepEqual(groupByField(movies, 'Director'), { A: 2, Unknown: 1 });
});

test('topNWithOther: keeps 7 named categories and folds the rest into Other', () => {
  const data = Object.fromEntries(Array.from({ length: 10 }, (_, i) => [`c${i}`, 100 - i]));
  const result = topNWithOther(data);
  assert.deepEqual(Object.keys(result), ['c0', 'c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'Other']);
  assert.equal(result.Other, 93 + 92 + 91);
});

test('topNWithOther: no Other when everything fits', () => {
  assert.deepEqual(topNWithOther({ a: 2, b: 1 }), { a: 2, b: 1 });
});

test('countIntoBuckets: half-open buckets, 4.0 counts in "4–6", last bucket is open', () => {
  assert.deepEqual(countIntoBuckets([0, 1.999, 2, 3.999, 4, 5.5, 8, 10], RATING_BUCKETS), [2, 2, 2, 0, 2]);
});

test('bucketToRange: half-open bucket → inclusive filter range', () => {
  assert.deepEqual(bucketToRange(RATING_BUCKETS[1], VOTE_STEP, VOTE_MAX), [2, 3.999]);
  assert.deepEqual(bucketToRange({ label: '60–90', min: 60, maxExclusive: 90 }, 1, 240), [60, 89]);
});

test('bucketToRange: open-ended bucket runs to the domain max', () => {
  assert.deepEqual(bucketToRange(RATING_BUCKETS[4], VOTE_STEP, VOTE_MAX), [8, 10]);
});

test('parseVote: unrated (missing, NaN, ≤ 0) is null; a real vote is its number', () => {
  for (const raw of [undefined, '', 'abc', '0', '0.0', '-1', 'Infinity']) assert.equal(parseVote(raw), null, String(raw));
  assert.equal(parseVote('7.25'), 7.25);
  assert.equal(parseVote('0.001'), 0.001);
});

test('drillableLabelAt: the label at an index unless it is missing, "Other" or "Unknown"', () => {
  const labels = ['Drama', 'Other', 'Unknown', 42];
  assert.equal(drillableLabelAt(labels, 0), 'Drama');
  assert.equal(drillableLabelAt(labels, 1), null);
  assert.equal(drillableLabelAt(labels, 2), null);
  assert.equal(drillableLabelAt(labels, 3), null);
  assert.equal(drillableLabelAt(labels, 9), null);
  assert.equal(drillableLabelAt(undefined, 0), null);
});

test('continuousYears: every year inclusive, empty when either end is null', () => {
  assert.deepEqual(continuousYears(1999, 2002), [1999, 2000, 2001, 2002]);
  assert.deepEqual(continuousYears(2001, 2001), [2001]);
  assert.deepEqual(continuousYears(null, 2001), []);
  assert.deepEqual(continuousYears(2001, null), []);
});

test('splitNames: trims and drops blanks', () => {
  assert.deepEqual(splitNames(' Drama, ,Crime ,'), ['Drama', 'Crime']);
  assert.deepEqual(splitNames(''), []);
  assert.deepEqual(splitNames(undefined), []);
});

test('topN / topBy: largest first, ties keep insertion order', () => {
  assert.deepEqual(topN({ a: 1, b: 3, c: 3, d: 2 }, 3), [['b', 3], ['c', 3], ['d', 2]]);
  assert.deepEqual(topBy({ x: { avg: 1 }, y: { avg: 5 } }, 1, (v) => v.avg), [['y', { avg: 5 }]]);
});

test('averagesBy: a movie counts toward every key; null values are skipped', () => {
  const movies = [
    movie({ Genres: 'Drama, Crime', 'Vote Average': '8' }),
    movie({ Genres: 'Drama', 'Vote Average': '6' }),
    movie({ Genres: 'Drama', 'Vote Average': '0' }), // unrated
  ];
  const avgs = averagesBy(movies, (m) => splitNames(m.Genres), (m) => (Number(m['Vote Average']) > 0 ? Number(m['Vote Average']) : null));
  assert.deepEqual(avgs, { Drama: { avg: 7, count: 2 }, Crime: { avg: 8, count: 1 } });
});

test('makeDoughnut: 7 named categories take the first 7 palette slots, Other the theme grey', () => {
  const data = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`c${i}`, 20 - i]));
  const grouped = topNWithOther(data);
  assert.equal(Object.keys(grouped).length, 8);
  for (const isDark of [true, false]) {
    const colours = makeDoughnut(grouped, 'x', isDark).datasets[0].backgroundColor as string[];
    assert.deepEqual(colours, [...CHART_PALETTE.slice(0, 7), OTHER_COLOR[isDark ? 'dark' : 'light']]);
  }
});

test('makeDoughnut: "Unknown" is grey too and doesn\'t use up a slot', () => {
  const colours = makeDoughnut({ A: 3, Unknown: 2, B: 1 }, 'x', true).datasets[0].backgroundColor as string[];
  assert.deepEqual(colours, [CHART_PALETTE[0], OTHER_COLOR.dark, CHART_PALETTE[1]]);
});

// B297: names from the catalogue that match Object.prototype members are ordinary categories.
// Expected records are built with Object.fromEntries: a `{ __proto__: 1 }` literal would set the
// prototype instead of a key.
const PROTO_NAMES = ['constructor', 'toString', '__proto__'];

test('groupByField: names like constructor/toString/__proto__ count like any other (B297)', () => {
  const listed = [
    movie({ Genres: 'constructor, Drama' }),
    movie({ Genres: 'constructor, toString' }),
    movie({ Genres: '__proto__' }),
  ];
  const counts = groupByField(listed, 'Genres');
  assert.deepEqual(counts, Object.fromEntries([['constructor', 2], ['Drama', 1], ['toString', 1], ['__proto__', 1]]));
  assert.equal(Object.getPrototypeOf(counts), Object.prototype);

  const single = PROTO_NAMES.map((name) => movie({ Director: name }));
  assert.deepEqual(groupByField(single, 'Director'), Object.fromEntries(PROTO_NAMES.map((name) => [name, 1])));
});

test('averagesBy / medianBy: names like constructor/toString/__proto__ keep their figures (B297)', () => {
  const movies = PROTO_NAMES.flatMap((name) => [
    movie({ Director: name, 'Vote Average': '6' }),
    movie({ Director: name, 'Vote Average': '8' }),
  ]).concat(movie({ Director: 'Plain', 'Vote Average': '5' }));
  const keysOf = (m: Movie) => [m.Director];
  const valueOf = (m: Movie) => parseVote(m['Vote Average']);

  assert.deepEqual(
    averagesBy(movies, keysOf, valueOf),
    Object.fromEntries([...PROTO_NAMES.map((name) => [name, { avg: 7, count: 2 }]), ['Plain', { avg: 5, count: 1 }]]),
  );
  assert.deepEqual(
    medianBy(movies, keysOf, valueOf),
    Object.fromEntries([
      ...PROTO_NAMES.map((name) => [name, { median: 7, mean: 7, count: 2 }]),
      ['Plain', { median: 5, mean: 5, count: 1 }],
    ]),
  );
});

test('topN / topNWithOther keep names like constructor/toString/__proto__ (B297)', () => {
  const counts = groupByField(PROTO_NAMES.flatMap((name, i) => Array.from({ length: i + 1 }, () => movie({ Genres: name }))), 'Genres');
  assert.deepEqual(topN(counts, 3), [['__proto__', 3], ['toString', 2], ['constructor', 1]]);
  assert.deepEqual(Object.entries(topNWithOther(counts, 2)), [['__proto__', 3], ['toString', 2], ['Other', 1]]);
});
