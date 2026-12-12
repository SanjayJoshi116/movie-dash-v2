import React, { useState } from 'react';
import { Slider } from 'antd';
import type { SliderRangeProps } from 'antd/es/slider';
import { boundAt, keepUntouchedBounds, toPosition, type SliderRange as Range, type SliderScale, type SliderTrack } from '../utils/filterSpans';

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

/**
 * Range slider that shows its value live while dragging but only commits on release, so a drag
 * across 20 years refilters (and re-persists) once instead of on every tick.
 *
 * A committed bound finer than `step` (e.g. a drill-down's 3.999 on a 0.1-step vote slider) is shown
 * step-aligned, and the slider reports that aligned value on every commit. An end the user didn't
 * move (its new value equals the aligned committed value) keeps its exact committed value instead.
 */
const RangeSlider: React.FC<RangeSliderProps> = ({ label, value, onCommit, formatValue, scale, ...rest }) => {
  const { min = 0, max = 100, step = 1 } = scale ?? rest;
  // The untouched-bound rule and the handle values live in filterSpans.ts (pure, unit-tested).
  const track: SliderTrack = scale ?? { min, max, step };
  const toDraft = (v: Range): Range => [toPosition(track, v[0]), toPosition(track, v[1])];
  const valueAt = (p: number) => boundAt(value, p, track);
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
      onChangeComplete={(v) => onCommit(keepUntouchedBounds(value, v as Range, track))}
    />
  );
};

export default RangeSlider;
