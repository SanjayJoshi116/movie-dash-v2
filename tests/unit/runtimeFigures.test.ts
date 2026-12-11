import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runtimeFigures } from '../../src/utils/runtimeFigures';
import { RUNTIME_BUCKETS } from '../../src/utils/chartBuckets';
import { bucketToRange } from '../../src/utils/statsHelpers';
import { movie } from './fixtures';

test('longest films: unknown runtimes left out, longest first, coverage counts them', () => {
  const f = runtimeFigures([
    movie({ Name: 'Short', Runtime: '90' }),
    movie({ Name: 'Unknown', Runtime: '0' }),
    movie({ Name: 'Long', Runtime: '200' }),
  ]);
  assert.deepEqual(f.longest.labels, ['Long', 'Short']);
  assert.deepEqual(f.longest.values, [200, 90]);
  assert.deepEqual(f.longest.coverage, { known: 2, total: 3, what: 'with known runtime' });
});

test('no coverage line when every runtime is known', () => {
  assert.equal(runtimeFigures([movie({ Runtime: '100' })]).longest.coverage, null);
});

test('vote by runtime bucket: unrated films skipped, an empty bucket is null with 0 films', () => {
  const f = runtimeFigures([
    movie({ Runtime: '100', 'Vote Average': '7.0' }),
    movie({ Runtime: '110', 'Vote Average': '0' }),
    movie({ Runtime: '95', 'Vote Average': '8.0' }),
  ]);
  const i = f.voteByRuntime.labels.indexOf('90–120 min');
  assert.equal(f.voteByRuntime.values[i], 7.5);
  assert.equal(f.voteByRuntime.counts?.[i], 2);
  assert.equal(f.voteByRuntime.values[0], null);
  assert.equal(f.voteByRuntime.counts?.[0], 0);
});

test('runtime by decade: in order, with the films behind each average', () => {
  const f = runtimeFigures([
    movie({ 'Release Year': '2001', Runtime: '100' }),
    movie({ 'Release Year': '1995', Runtime: '120' }),
    movie({ 'Release Year': '2009', Runtime: '141' }),
    movie({ 'Release Year': '2005', Runtime: '0' }),
  ]);
  assert.deepEqual(f.runtimeByDecade.labels, ['1990s', '2000s']);
  assert.deepEqual(f.runtimeByDecade.values, [120, 121]);
  assert.deepEqual(f.runtimeByDecade.counts, [1, 2]);
});

test('Top 50 Longest carries the film behind each bar', () => {
  const short = movie({ Name: 'Short', Runtime: '90' });
  const long = movie({ Name: 'Long', Runtime: '200' });
  assert.deepEqual(runtimeFigures([short, long]).longest.films, [long, short]);
});

test('runtime distribution: each bar counts what its drill-down range lists', () => {
  const runtimes = [45, 59, 60, 89, 90, 119, 120, 179, 180, 240, 0];
  const rows = runtimes.map((r) => movie({ Runtime: String(r) }));
  const f = runtimeFigures(rows);
  const max = Math.max(...runtimes);
  RUNTIME_BUCKETS.forEach((bucket, i) => {
    const [lo, hi] = bucketToRange(bucket, 1, max);
    const listed = runtimes.filter((r) => r > 0 && r >= lo && r <= hi).length;
    assert.equal(f.distribution.values[i], listed, bucket.label);
  });
  assert.deepEqual(f.distribution.coverage, { known: 10, total: 11, what: 'with known runtime' });
});
