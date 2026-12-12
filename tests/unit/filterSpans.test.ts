import { test } from 'node:test';
import assert from 'node:assert/strict';
import { alignToStep, boundAt, clampRange, computeFilterSpans, keepUntouchedBounds, niceStep, settleCommit, logScale, roundSignificant, LOG_FLOOR, LOG_STEPS, type SliderTrack } from '../../src/utils/filterSpans';
import type { Movie } from '../../src/types/movie';

test('alignToStep: matches rc-slider alignment (B117)', () => {
  assert.equal(alignToStep(3.999, 0, 10, 0.1), 4);
  assert.equal(alignToStep(2, 0, 10, 0.1), 2);
  assert.equal(alignToStep(2.04, 0, 10, 0.1), 2);
  assert.equal(alignToStep(0.30000000000000004, 0, 10, 0.1), 0.3);
  // min and max are always allowed, even off the step grid
  assert.equal(alignToStep(99, 3, 100, 10), 100);
  assert.equal(alignToStep(-5, 0, 10, 1), 0);
  assert.equal(alignToStep(7, 0, 10, null), 7);
});

test('niceStep: 1/2/5 × 10^k, at least 1 (B118)', () => {
  assert.equal(niceStep(27_990_000), 20_000_000);
  assert.equal(niceStep(55), 50);
  assert.equal(niceStep(10), 10);
  assert.equal(niceStep(0.4), 1);
  assert.equal(niceStep(NaN), 1);
});

test('computeFilterSpans: runtime ≤ 0 is unknown (B119)', () => {
  const movies = [{ Runtime: '0' }, { Runtime: '85' }, { Runtime: '130' }] as Movie[];
  const spans = computeFilterSpans(movies);
  assert.equal(spans.runtimeMin, 85);
  assert.equal(spans.runtimeMax, 130);
});

test('clampRange: clamps into the span, full span → null, no overlap kept (Movies) or reset (Stats)', () => {
  const r: [number, number] = [1990, 2000];
  assert.equal(clampRange(r, 1980, 2020), r); // unchanged → same object
  assert.deepEqual(clampRange([1970, 2000], 1980, 2020), [1980, 2000]);
  assert.equal(clampRange([1970, 2030], 1980, 2020), null);
  const apart: [number, number] = [1900, 1910];
  assert.equal(clampRange(apart, 1980, 2020), apart);
  assert.equal(clampRange(apart, 1980, 2020, true), null);
  assert.equal(clampRange(null, 1980, 2020), null);
});

// ── Order-of-magnitude revenue track (`movies-revenue-and-view`) ──

test('roundSignificant: two figures, more when asked', () => {
  assert.equal(roundSignificant(1_082_600, 2), 1_100_000);
  assert.equal(roundSignificant(2_586_000_000, 2), 2_600_000_000);
  assert.equal(roundSignificant(1_024_300, 3), 1_020_000);
  assert.equal(roundSignificant(0.123, 2), 0.12);
});

test('logScale: linear (null) under ten times the start', () => {
  assert.equal(logScale(1_000_000, 9_999_999), null);
  assert.equal(logScale(10, 9_000_000), null); // start is the $1M floor
  assert.equal(logScale(50_000_000, 400_000_000), null);
  assert.notEqual(logScale(1_000_000, 10_000_000), null);
});

test('logScale: the ends are exactly the data span', () => {
  const s = logScale(10, 2_923_706_026)!;
  assert.equal(s.fromSlider(0), 10);
  assert.equal(s.fromSlider(LOG_STEPS), 2_923_706_026);
  assert.equal(s.toSlider(10), 0);
  assert.equal(s.toSlider(2_923_706_026), LOG_STEPS);
});

test('logScale: amounts at or below $1M sit at the left end', () => {
  const s = logScale(10, 2_900_000_000)!;
  assert.equal(s.toSlider(500_000), 0);
  assert.equal(s.toSlider(LOG_FLOOR), 0);
});

test('logScale: on $10–$2.9B the $10M–$100M band is about 29 positions', () => {
  const s = logScale(10, 2_900_000_000)!;
  const band = s.toSlider(100_000_000) - s.toSlider(10_000_000);
  assert.ok(band > 28 && band < 30, String(band));
});

test('logScale: one key press from either end of $1M–$2.8B', () => {
  const s = logScale(1_000_000, 2_800_000_000)!;
  assert.equal(s.fromSlider(1), 1_100_000);
  assert.equal(s.fromSlider(LOG_STEPS - 1), 2_600_000_000);
});

test('logScale: every position differs from its neighbours, even on a small span', () => {
  for (const [min, max] of [[1_000_000, 11_000_000], [1_000_000, 2_800_000_000], [10, 2_923_706_026]]) {
    const s = logScale(min, max)!;
    for (let p = 1; p <= LOG_STEPS; p++) {
      assert.ok(s.fromSlider(p) > s.fromSlider(p - 1), `${min}–${max} at ${p}`);
    }
  }
});

test('logScale: a value round-trips to within one position', () => {
  const s = logScale(10, 2_900_000_000)!;
  for (let p = 1; p < LOG_STEPS; p++) {
    assert.ok(Math.abs(s.toSlider(s.fromSlider(p)) - p) < 1, String(p));
  }
});

// The range sliders' untouched-bound rule (RangeSlider, range-slider-bound-rule).
const VOTE_TRACK: SliderTrack = { min: 0, max: 10, step: 0.1 };

test('keepUntouchedBounds: one handle moved keeps the other bound exactly', () => {
  // A drill-down's 2–3.999 shows as 2–4.0; the lower handle moves to 2.5.
  assert.deepEqual(keepUntouchedBounds([2, 3.999], [2.5, 4], VOTE_TRACK), [2.5, 3.999]);
  assert.deepEqual(keepUntouchedBounds([2, 3.999], [2, 6], VOTE_TRACK), [2, 6]);
});

// spec: movie-browsing | Handles dragged past each other
test('keepUntouchedBounds: crossed handles keep the untouched bound at the other index', () => {
  // The lower handle dragged past the upper one to 5.0: rc-slider reports [4.0, 5.0], sorted.
  assert.deepEqual(keepUntouchedBounds([2, 3.999], [4, 5], VOTE_TRACK), [3.999, 5]);
  // The upper handle dragged below the lower one.
  assert.deepEqual(keepUntouchedBounds([2.001, 6], [1, 2], VOTE_TRACK), [1, 2.001]);
});

test('keepUntouchedBounds: both moved, equal ends, and each bound used once', () => {
  assert.deepEqual(keepUntouchedBounds([2, 3.999], [5, 7], VOTE_TRACK), [5, 7]);
  // Both handles on one position: one is the committed bound, the other the plain position.
  assert.deepEqual(keepUntouchedBounds([3.999, 6], [4, 4], VOTE_TRACK), [3.999, 4]);
  // Unchanged commit (a keyboard step that hit an end) returns the exact committed range.
  assert.deepEqual(keepUntouchedBounds([2.04, 3.999], [2, 4], VOTE_TRACK), [2.04, 3.999]);
  // No step: positions aren't aligned, so only an exact match counts as untouched.
  assert.deepEqual(keepUntouchedBounds([1.5, 7], [1.5, 8], { min: 0, max: 10, step: null }), [1.5, 8]);
});

// spec: movie-browsing | Revenue bound on the order-of-magnitude track
test('keepUntouchedBounds: on a log revenue track positions are compared and a moved end is converted back', () => {
  const scale = logScale(500_000, 2_800_000_000)!;
  const track: SliderTrack = scale;
  const exactLow = 12_345_678; // a drill-down bound between two positions
  const lowPos = alignToStep(scale.toSlider(exactLow), scale.min, scale.max, scale.step);
  const result = keepUntouchedBounds([exactLow, 2_800_000_000], [lowPos, 80], track);
  assert.equal(result[0], exactLow);
  assert.equal(result[1], scale.fromSlider(80));
  assert.notEqual(result[1], 80); // dollars, not a position
});

test('boundAt: a handle on a committed bound reads that exact bound, elsewhere the position value', () => {
  assert.equal(boundAt([2, 3.999], 4, VOTE_TRACK), 3.999);
  assert.equal(boundAt([2, 3.999], 2, VOTE_TRACK), 2);
  assert.equal(boundAt([2, 3.999], 5.3, VOTE_TRACK), 5.3);
  const scale = logScale(500_000, 2_800_000_000)!;
  const exactLow = 12_345_678;
  const lowPos = alignToStep(scale.toSlider(exactLow), scale.min, scale.max, scale.step);
  assert.equal(boundAt([exactLow, 2_800_000_000], lowPos, scale), exactLow);
  assert.equal(boundAt([exactLow, 2_800_000_000], 50, scale), scale.fromSlider(50));
});

test('settleCommit: an own commit landing late never pulls the draft back while a newer one is pending (B317)', () => {
  // Three keyboard steps committed before the first address update lands.
  let state = { inFlight: [[1951, 1960], [1952, 1960], [1953, 1960]] as [number, number][], resync: false };
  state = settleCommit(state.inFlight, [1951, 1960]);
  assert.deepEqual(state, { inFlight: [[1952, 1960], [1953, 1960]], resync: false }, 'older step landed: keep the draft');
  state = settleCommit(state.inFlight, [1953, 1960]);
  assert.deepEqual(state, { inFlight: [], resync: true }, 'the newest landed (a skipped one dropped): resync');
  assert.deepEqual(settleCommit([[1951, 1960]], [1955, 1958]), { inFlight: [], resync: true }, 'an outside change resyncs and forgets pending commits');
  assert.deepEqual(settleCommit([], [1950, 1960]), { inFlight: [], resync: true }, 'nothing pending: plain resync');
});
