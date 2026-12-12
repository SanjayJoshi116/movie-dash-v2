import { VOTE_MAX } from './statsHelpers';

/**
 * Chart buckets in one file: the type, the counting and drill-down helpers, and the definitions shared
 * by the charts that count with them, their drill-down clicks and the e2e tests that check those
 * counts — one copy, so the expectations can't drift from the app.
 */

// A chart's buckets are declared once and used both to count and to build the drill-down
// filter, so the list a click opens always matches the bar. Buckets are half-open
// [min, maxExclusive); the last bucket of a domain uses maxExclusive = Infinity.

export interface Bucket {
  label: string;
  min: number;
  maxExclusive: number;
}

export function bucketIndexOf(value: number, buckets: readonly Bucket[]): number {
  return buckets.findIndex((b) => value >= b.min && value < b.maxExclusive);
}

export function countIntoBuckets(values: number[], buckets: readonly Bucket[]): number[] {
  const counts = buckets.map(() => 0);
  values.forEach((v) => {
    const i = bucketIndexOf(v, buckets);
    if (i >= 0) counts[i] += 1;
  });
  return counts;
}

/**
 * Converts a half-open bucket into the Movies page's inclusive [lo, hi] range filter:
 * hi = maxExclusive − step (step = the data's precision), or `domainMax` for an open-ended bucket.
 */
export function bucketToRange(bucket: Bucket, step: number, domainMax: number): [number, number] {
  const decimals = Math.max(0, -Math.floor(Math.log10(step)));
  const hi = Number.isFinite(bucket.maxExclusive)
    ? Number((bucket.maxExclusive - step).toFixed(decimals))
    : Math.max(bucket.min, domainMax);
  return [bucket.min, hi];
}

/** What a bucket's values are measured in, for `bucketRangeText`. */
export type BucketUnit = 'vote' | 'runtime';

/**
 * What a bucket includes, in words (`bucket-tooltip-bounds`): the bar keeps its short label ("4–6"),
 * the tooltip and the data table say "4.0 to under 6.0". Built from `min`/`maxExclusive`, the same
 * bounds the counting and `bucketToRange` use. Votes: one decimal, the open last bucket reaches 10.0.
 * Runtime: whole minutes; a bucket from 0 is "under N min", the open last one "N min and over".
 */
export function bucketRangeText(bucket: Bucket, unit: BucketUnit): string {
  const open = !Number.isFinite(bucket.maxExclusive);
  if (unit === 'vote') {
    const v = (n: number) => n.toFixed(1);
    return open ? `${v(bucket.min)} to ${v(VOTE_MAX)}` : `${v(bucket.min)} to under ${v(bucket.maxExclusive)}`;
  }
  if (open) return `${bucket.min} min and over`;
  if (bucket.min <= 0) return `under ${bucket.maxExclusive} min`;
  return `${bucket.min} to under ${bucket.maxExclusive} min`;
}

/** Dashboard "Rating Distribution": half-open; the last bucket also takes 10.0. */
export const RATING_BUCKETS: Bucket[] = [
  { label: '0–2', min: 0, maxExclusive: 2 },
  { label: '2–4', min: 2, maxExclusive: 4 },
  { label: '4–6', min: 4, maxExclusive: 6 },
  { label: '6–8', min: 6, maxExclusive: 8 },
  { label: '8–10', min: 8, maxExclusive: Infinity },
];

/** Stats › Ratings "Vote Average Distribution": 0–1 … 9–10, half-open; the last bucket also takes 10.0. */
export const VOTE_BUCKETS: Bucket[] = Array.from({ length: 10 }, (_, i) => ({
  label: `${i}–${i + 1}`,
  min: i,
  maxExclusive: i === 9 ? Infinity : i + 1,
}));

/**
 * Stats › Runtime "Runtime Distribution": half-open [min, maxExclusive), so a 90-minute film is in
 * 90–120 only. The open-ended last bucket drills down to the dataset's actual max runtime.
 */
export const RUNTIME_BUCKETS: Bucket[] = [
  { label: '< 60 min',    min: 0,   maxExclusive: 60 },
  { label: '60–90 min',   min: 60,  maxExclusive: 90 },
  { label: '90–120 min',  min: 90,  maxExclusive: 120 },
  { label: '120–150 min', min: 120, maxExclusive: 150 },
  { label: '150–180 min', min: 150, maxExclusive: 180 },
  { label: '> 180 min',   min: 180, maxExclusive: Infinity },
];
