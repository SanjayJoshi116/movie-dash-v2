import type { FilterState, Movie } from '../types/movie';
import { movieNumbers } from './movieNumbers';

export interface FilterSpans {
  yearMin: number;
  yearMax: number;
  runtimeMin: number;
  runtimeMax: number;
  revenueMin: number;
  revenueMax: number;
}

/** Min/max of each range-filterable field in the data — the range sliders' bounds. */
export function computeFilterSpans(movies: Movie[]): FilterSpans {
  let yLo = Infinity, yHi = -Infinity;
  let rLo = Infinity, rHi = -Infinity;
  let revLo = Infinity, revHi = -Infinity;
  movies.forEach((m) => {
    // Unknown values (null: runtime/revenue ≤ 0, B119) don't widen a span.
    const { year: y, runtime: r, revenue: rev } = movieNumbers(m);
    if (y !== null) { if (y < yLo) yLo = y; if (y > yHi) yHi = y; }
    if (r !== null) { if (r < rLo) rLo = r; if (r > rHi) rHi = r; }
    if (rev !== null) { if (rev < revLo) revLo = rev; if (rev > revHi) revHi = rev; }
  });
  return {
    yearMin: isFinite(yLo) ? yLo : 1900,
    yearMax: isFinite(yHi) ? yHi : new Date().getFullYear(),
    runtimeMin: isFinite(rLo) ? rLo : 0,
    runtimeMax: isFinite(rHi) ? rHi : 240,
    revenueMin: isFinite(revLo) ? revLo : 0,
    revenueMax: isFinite(revHi) ? revHi : 1_000_000_000,
  };
}

/**
 * Clamps `range` to `[min, max]`; a range covering the whole span becomes null (no filter). Returns
 * `range` itself when nothing changed. A range with no overlap is kept as-is by default (Movies: it
 * matches nothing, but its chip stays visible so the user can remove it); `resetOnNoOverlap` makes it
 * null instead (Stats, which has no chip to show a stale range).
 */
export function clampRange(
  range: [number, number] | null, min: number, max: number, resetOnNoOverlap = false,
): [number, number] | null {
  if (!range) return null;
  const lo = Math.min(Math.max(range[0], min), max);
  const hi = Math.min(Math.max(range[1], min), max);
  if (lo > hi || range[1] < min || range[0] > max) return resetOnNoOverlap ? null : range;
  if (lo <= min && hi >= max) return null; // clamps to the full span = no filter
  return lo === range[0] && hi === range[1] ? range : [lo, hi];
}

/**
 * Clamps restored year/runtime/revenue ranges to the current data's span (the data may have
 * changed since they were saved — e.g. after deletes). Returns `filters` itself if nothing changed.
 */
export function clampFiltersToSpans(filters: FilterState, spans: FilterSpans): FilterState {
  const yearRange = clampRange(filters.yearRange, spans.yearMin, spans.yearMax);
  const runtimeRange = clampRange(filters.runtimeRange, spans.runtimeMin, spans.runtimeMax);
  const revenueRange = clampRange(filters.revenueRange, spans.revenueMin, spans.revenueMax);
  if (yearRange === filters.yearRange && runtimeRange === filters.runtimeRange && revenueRange === filters.revenueRange) {
    return filters;
  }
  return { ...filters, yearRange, runtimeRange, revenueRange };
}

/**
 * The value a slider with this `min`/`max`/`step` shows for `v` — the same alignment
 * `@rc-component/slider` applies (nearest step from `min`, decimals cut to the inputs' precision,
 * `min` and `max` always allowed). `RangeSlider` uses it to tell an untouched handle from a moved one.
 */
export function alignToStep(v: number, min: number, max: number, step: number | null | undefined): number {
  const clamped = Math.min(Math.max(v, min), max);
  if (!step || step <= 0) return clamped;
  const decimals = (n: number) => (String(n).split('.')[1] ?? '').length;
  const fixed = Number((min + Math.round((clamped - min) / step) * step).toFixed(Math.max(decimals(step), decimals(min), decimals(max))));
  const candidates = fixed >= min && fixed <= max ? [fixed, min, max] : [min, max];
  // Same tie-break as rc-slider: on equal distance the later candidate wins.
  let best = candidates[0];
  for (const c of candidates) if (Math.abs(clamped - c) <= Math.abs(clamped - best)) best = c;
  return best;
}

/** A slider's committed or reported range: [low, high]. */
export type SliderRange = [number, number];
type Range = SliderRange;

/**
 * A range slider's track as `RangeSlider` sees it: positions `min`…`max` by `step`, and, on a
 * non-linear (`SliderScale`) track, the value ↔ position converters (identity otherwise).
 */
export interface SliderTrack {
  min: number;
  max: number;
  /** `null` = no step (antd's `step={null}`): positions aren't aligned. */
  step: number | null;
  toSlider?: (value: number) => number;
  fromSlider?: (position: number) => number;
}

const identity = (v: number) => v;

/** A value's position on `track` (the value itself on a linear track). */
export const toPosition = (track: SliderTrack, value: number): number => (track.toSlider ?? identity)(value);

const sameRange = (a: Range, b: Range) => a[0] === b[0] && a[1] === b[1];

/**
 * A committed value arrived (B317). `inFlight` holds the slider's own commits not seen back yet, oldest
 * first: where the committed value comes back asynchronously (Stats commits through the address),
 * a keyboard step can commit again before the previous step lands. If the value is one of them it is
 * that commit landing: earlier ones are dropped, and the draft resyncs only when no newer commit is
 * still on its way (resyncing to the older value would make the next step start from it). Any other
 * value came from outside (a chip, Reset, a drill-down): forget the pending commits and resync.
 */
export function settleCommit(inFlight: readonly Range[], value: Range): { inFlight: Range[]; resync: boolean } {
  const at = inFlight.findIndex((r) => sameRange(r, value));
  if (at < 0) return { inFlight: [], resync: true };
  const rest = inFlight.slice(at + 1);
  return { inFlight: rest, resync: rest.length === 0 };
}

/**
 * The range a slider commit stands for (`RangeSlider`'s `onCommit`). rc-slider reports positions
 * aligned to `step`, so an end whose new position equals its committed bound's aligned position is
 * an end the user didn't move: it keeps its exact committed value (a drill-down's 3.999 on a 0.1 track
 * stays 3.999). Handles can cross (rc-slider's `allowCross` defaults to true) and values come back
 * sorted, so an untouched bound may arrive at the other index: match by index first, then the other
 * bound, using each committed bound at most once. Compared in positions; a moved end is converted back.
 */
export function keepUntouchedBounds(value: Range, next: Range, track: SliderTrack): Range {
  const { min, max, step, toSlider = identity, fromSlider = identity } = track;
  const aligned = value.map((v) => alignToStep(toSlider(v), min, max, step));
  // In place = the handle reports its own committed bound; taken = that bound is already given out
  // (kept apart: a bound taken by the other handle must not make this handle count as in place, B311).
  const inPlace = next.map((n, i) => n === aligned[i]);
  const taken = [...inPlace];
  return next.map((n, i) => {
    if (inPlace[i]) return value[i];
    const j = 1 - i;
    if (!taken[j] && n === aligned[j]) { taken[j] = true; return value[j]; }
    return fromSlider(n);
  }) as Range;
}

/**
 * What a handle at `position` stands for: the exact committed bound when it sits on one (rc-slider
 * reports step-aligned positions), else the position's own value. Drives the handle tooltip and
 * `aria-valuetext`.
 */
export function boundAt(value: Range, position: number, track: SliderTrack): number {
  const { min, max, step, toSlider = identity, fromSlider = identity } = track;
  const at = alignToStep(position, min, max, step);
  return value.find((v) => alignToStep(toSlider(v), min, max, step) === at) ?? fromSlider(position);
}

/** The largest 1, 2 or 5 × 10^k not above `x` (at least 1) — a readable slider step. */
export function niceStep(x: number): number {
  if (!Number.isFinite(x) || x <= 1) return 1;
  const pow = 10 ** Math.floor(Math.log10(x));
  const lead = x / pow;
  return (lead >= 5 ? 5 : lead >= 2 ? 2 : 1) * pow;
}

/** A slider track that maps positions to values non-linearly (`RangeSlider`'s `scale`). */
export interface SliderScale {
  /** The track in positions: `min`…`max` by `step`. */
  min: number;
  max: number;
  step: number;
  /** Value → position (clamped to the track). */
  toSlider: (value: number) => number;
  /** Position → value: the ends are exactly the data's min/max. */
  fromSlider: (position: number) => number;
}

/** Revenue at or below this sits at the left end of an order-of-magnitude track. */
export const LOG_FLOOR = 1_000_000;
/** Positions on an order-of-magnitude track: a key press is one hundredth of it. */
export const LOG_STEPS = 100;

/** `v` rounded to `digits` significant figures. */
export function roundSignificant(v: number, digits: number): number {
  if (!Number.isFinite(v) || v === 0) return v;
  const scale = 10 ** (Math.floor(Math.log10(Math.abs(v))) - digits + 1);
  // Divide by a power of ten below 1 rather than multiply by its float, which drifts (0.1 * 3).
  return scale >= 1 ? Math.round(v / scale) * scale : Math.round(v * (1 / scale)) / (1 / scale);
}

/**
 * An order-of-magnitude track for `min`…`max` (box office revenue, `movies-revenue-and-view`):
 * equal distances multiply the amount by the same factor, from `max(min, LOG_FLOOR)` up; amounts at
 * or below that sit at position 0. Position 0 is exactly `min` and `LOG_STEPS` exactly `max`; other
 * positions are rounded to two significant figures, more only where two would equal a neighbouring
 * position's amount, so every key press changes the value. `null` (stay linear) when `max` is less
 * than ten times the start.
 */
export function logScale(min: number, max: number): SliderScale | null {
  const lo = Math.max(min, LOG_FLOOR);
  if (!Number.isFinite(max) || max < 10 * lo) return null;
  const span = Math.log(max / lo);
  const raw = (p: number) => lo * Math.exp((span * p) / LOG_STEPS);
  const roundAt = (p: number, digits: number) =>
    p <= 0 ? min : p >= LOG_STEPS ? max : Math.min(Math.max(roundSignificant(raw(p), digits), min), max);
  return {
    min: 0,
    max: LOG_STEPS,
    step: 1,
    toSlider: (v) => (v <= lo ? 0 : v >= max ? LOG_STEPS : (LOG_STEPS * Math.log(v / lo)) / span),
    fromSlider: (p) => {
      if (p <= 0) return min;
      if (p >= LOG_STEPS) return max;
      for (let digits = 2; digits < 10; digits++) {
        const v = roundAt(p, digits);
        if (v > roundAt(p - 1, digits) && v < roundAt(p + 1, digits)) return v;
      }
      return raw(p);
    },
  };
}
