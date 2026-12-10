import React, { useState } from 'react';
import { Slider } from 'antd';
import type { SliderRangeProps } from 'antd/es/slider';
import { alignToStep, type SliderScale } from '../utils/filterSpans';

type Range = [number, number];

interface RangeSliderProps extends Omit<SliderRangeProps, 'range' | 'value' | 'defaultValue' | 'onChange' | 'onChangeComplete' | 'ariaLabelForHandle' | 'ariaValueTextFormatterForHandle'> {
  /** What the range filters (e.g. "Release year"); names the handles "<label> minimum"/"<label> maximum". */
  label: string;
  /** The committed range (what the filter currently uses). */
  value: Range;
  /** Called once when the user releases the handle (or per keyboard step) — not on every drag tick. */
  onCommit: (value: Range) => void;
  /**
   * How a value reads, in the handle tooltip and to assistive technology (`aria-valuetext`). Given
   * real values even on a `scale` track.
   */
  formatValue?: (value: number) => string;
  /**
   * A non-linear track (e.g. `logScale` for revenue): the slider then works in positions
   * (`scale.min`…`scale.max` by `scale.step`, overriding those props) and `value`/`onCommit` stay in
   * real values.
   */
  scale?: SliderScale | null;
}

const identity = (v: number) => v;

/**
 * Range slider that shows its value live while dragging but only commits on release, so a drag
 * across 20 years refilters (and re-persists) once instead of on every tick.
 *
 * A committed bound finer than `step` (e.g. a drill-down's 3.999 on a 0.1-step vote slider) is shown
 * step-aligned, and the slider reports that aligned value on every commit. An end the user didn't
 * move (its new value equals the aligned committed value) keeps its exact committed value instead.
 */
const RangeSlider: React.FC<RangeSliderProps> = ({ label, value, onCommit, formatValue, scale, ...rest }) => {
  const toSlider = scale?.toSlider ?? identity;
  const fromSlider = scale?.fromSlider ?? identity;
  const { min = 0, max = 100, step = 1 } = scale ?? rest;
  // Handles can cross (rc-slider's allowCross defaults to true) and values come back sorted, so an
  // untouched bound may arrive at the other index. Match by index first, then the other bound,
  // using each committed bound at most once.
  // Compared in slider units (positions on a `scale` track); a moved end is converted back.
  const keepUntouched = (next: Range): Range => {
    const aligned = value.map((v) => alignToStep(toSlider(v), min, max, step));
    const used = next.map((n, i) => n === aligned[i]);
    return next.map((n, i) => {
      if (used[i]) return value[i];
      const j = 1 - i;
      if (!used[j] && n === aligned[j]) { used[j] = true; return value[j]; }
      return fromSlider(n);
    }) as Range;
  };
  const toDraft = (v: Range): Range => [toSlider(v[0]), toSlider(v[1])];
  // What a handle at position `p` stands for: the exact committed bound when it sits on one (rc-slider
  // reports step-aligned positions), else the position's own value.
  const valueAt = (p: number) => value.find((v) => alignToStep(toSlider(v), min, max, step) === alignToStep(p, min, max, step)) ?? fromSlider(p);
  const [draft, setDraft] = useState<Range>(() => toDraft(value));
  // Committed value changed from outside (chip removed, "Clear all", drill-down), or the scale did
  // (the data's span moved, so the same values sit at other positions) — resync the draft.
  // Render-phase prev-value pattern, not an effect (see App.tsx / CLAUDE.md).
  const [prev, setPrev] = useState({ value, scale });
  if (value[0] !== prev.value[0] || value[1] !== prev.value[1] || scale !== prev.scale) {
    setPrev({ value, scale });
    setDraft(toDraft(value));
  }

  return (
    <Slider
      {...rest}
      min={min}
      max={max}
      step={step}
      {...(formatValue ? {
        tooltip: { ...rest.tooltip, formatter: (p?: number) => (p === undefined ? null : formatValue(valueAt(p))) },
        ariaValueTextFormatterForHandle: (p: number) => formatValue(valueAt(p)),
      } : {})}
      range
      ariaLabelForHandle={[`${label} minimum`, `${label} maximum`]}
      value={draft}
      onChange={(v) => setDraft(v as Range)}
      onChangeComplete={(v) => onCommit(keepUntouched(v as Range))}
    />
  );
};

export default RangeSlider;
