import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  RATING_BUCKETS, RUNTIME_BUCKETS, VOTE_BUCKETS, bucketRangeText, bucketToRange, type Bucket, type BucketUnit,
} from '../../src/utils/chartBuckets';
import { VOTE_STEP } from '../../src/utils/statsHelpers';

// spec: analytics-drilldown | Rating bucket tooltip
test('bucketRangeText: rating buckets say "a to under b", the last reaches 10.0', () => {
  assert.deepEqual(RATING_BUCKETS.map((b) => bucketRangeText(b, 'vote')), [
    '0.0 to under 2.0', '2.0 to under 4.0', '4.0 to under 6.0', '6.0 to under 8.0', '8.0 to 10.0',
  ]);
});

// spec: analytics-drilldown | Last buckets
test('bucketRangeText: the last vote bucket reads 9.0 to 10.0, the last runtime bucket is open-ended', () => {
  assert.equal(bucketRangeText(VOTE_BUCKETS[0], 'vote'), '0.0 to under 1.0');
  assert.equal(bucketRangeText(VOTE_BUCKETS[9], 'vote'), '9.0 to 10.0');
  assert.deepEqual(RUNTIME_BUCKETS.map((b) => bucketRangeText(b, 'runtime')), [
    'under 60 min', '60 to under 90 min', '90 to under 120 min', '120 to under 150 min', '150 to under 180 min',
    '180 min and over',
  ]);
});

/** The numbers a text names, in order. */
const numbersIn = (text: string) => [...text.matchAll(/\d+(?:\.\d+)?/g)].map((m) => Number(m[0]));

test("bucketRangeText: a closed bucket's bounds are bucketToRange's inclusive range plus one step", () => {
  const cases: [readonly Bucket[], BucketUnit, number, number][] = [
    [RATING_BUCKETS, 'vote', VOTE_STEP, 10],
    [VOTE_BUCKETS, 'vote', VOTE_STEP, 10],
    [RUNTIME_BUCKETS, 'runtime', 1, 240],
  ];
  for (const [buckets, unit, step, domainMax] of cases) {
    for (const bucket of buckets) {
      const [lo, hi] = bucketToRange(bucket, step, domainMax);
      const nums = numbersIn(bucketRangeText(bucket, unit));
      if (!Number.isFinite(bucket.maxExclusive)) {
        assert.equal(nums[0], lo, bucket.label);
        if (unit === 'vote') assert.equal(nums[1], hi, bucket.label);
      } else {
        const upper = nums[nums.length - 1];
        assert.equal(Number((upper - step).toFixed(3)), hi, bucket.label);
        if (bucket.min > 0) assert.equal(nums[0], lo, bucket.label);
      }
    }
  }
});
