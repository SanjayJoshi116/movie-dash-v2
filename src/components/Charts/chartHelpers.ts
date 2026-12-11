import { useMemo } from 'react';
import type { ActiveElement, ChartEvent } from 'chart.js';
import { useLatest } from '../../hooks/useLatest';

/** What activating a chart element does: drill down to Movies, or open one film (`dashboard-chart-access` hint). */
export type ClickAction = 'drill' | 'film';
/** The element kind a chart's hint names. */
export type ClickNoun = 'bar' | 'point' | 'segment' | 'cell';

/** The click props every clickable chart wrapper takes, read through `useLatest` at event time. */
export interface ClickProps {
  onElementClick?: (index: number) => void;
  /** Elements for which this returns false (e.g. "Other"/"Unknown") get no pointer cursor and no click. */
  isClickable?: (index: number) => boolean;
  /** What a click does, for the card's hint; default `'drill'`. */
  clickAction?: ClickAction;
}

/** The hint under a clickable chart's title, worded for the primary input (`coarse` = touch). */
export function chartHint(noun: ClickNoun, action: ClickAction, coarse: boolean): string {
  const outcome = action === 'film' ? 'open the film' : 'see those movies';
  return coarse ? `Tap a ${noun} twice to ${outcome}` : `Click a ${noun} to ${outcome}`;
}

// The type of the last pointer that went down anywhere on the page: `pointerdown` always comes
// before the `click` of the same tap (WebKit doesn't reliably hand Chart.js a PointerEvent for the
// click itself). Installed when the first clickable chart builds its handlers — before any tap, so
// the first tap's `pointerdown` is already seen — and a page without clickable charts never listens.
let lastPointerType = 'mouse';
let listening = false;
function listenForPointerType(): void {
  if (listening || typeof window === 'undefined') return;
  listening = true;
  window.addEventListener('pointerdown', (e) => { lastPointerType = e.pointerType; }, { capture: true, passive: true });
}
const currentPointerType = (): string => lastPointerType;

/**
 * Chart.js `onClick`/`onHover` that read the latest props from `latest` when they fire, so the
 * options object built around them doesn't depend on the caller's function identities (B13).
 * Both use the same element list and the same `isClickable` check, so the pointer cursor shows
 * exactly where a click drills down (the e2e drill-down tests rely on that cursor).
 *
 * Touch takes two taps (`dashboard-chart-access`): the first tap on an element only arms it (Chart.js's
 * `touchstart` already shows its tooltip, so the reader sees the value first), a second tap on the same
 * element acts. A tap on another element re-arms; a tap or hover on no element disarms. A mouse click
 * acts at once. `pointerType` is injectable for tests.
 */
export function clickHandlers(latest: { readonly current: ClickProps }, pointerType: () => string = currentPointerType) {
  if (pointerType === currentPointerType) listenForPointerType();
  let armed: number | null = null;
  const target = (elements: ActiveElement[]): number | null => {
    if (!elements.length) return null;
    const { index } = elements[0];
    return (latest.current.isClickable?.(index) ?? true) ? index : null;
  };
  return {
    onClick: (_evt: ChartEvent, elements: ActiveElement[]) => {
      const index = target(elements);
      if (index === null) {
        armed = null;
        return;
      }
      if (pointerType() === 'touch' && armed !== index) {
        armed = index;
        return;
      }
      armed = null;
      latest.current.onElementClick?.(index);
    },
    onHover: (evt: ChartEvent, elements: ActiveElement[]) => {
      if (!elements.length) armed = null;
      (evt.native?.target as HTMLElement | undefined)?.style.setProperty('cursor', target(elements) !== null ? 'pointer' : 'default');
    },
  };
}

/**
 * What a chart with no click handler gets: an `onHover` that clears the cursor, so a pointer left
 * by an earlier clickable state doesn't stay on a chart that no longer drills down (B183).
 */
export const NOT_CLICKABLE = {
  onHover: (evt: ChartEvent) => {
    (evt.native?.target as HTMLElement | undefined)?.style.setProperty('cursor', '');
  },
};

/**
 * The options fragment a clickable wrapper spreads: `clickHandlers` when `onElementClick` is set,
 * else `NOT_CLICKABLE`. Callbacks are read at event time (useLatest), so the result changes only when
 * a handler appears or disappears — put it in the options memo deps, never the callback props (B13).
 */
export function useClickHandlers({ onElementClick, isClickable }: ClickProps) {
  const latest = useLatest({ onElementClick, isClickable });
  const clickable = onElementClick !== undefined;
  return useMemo(() => (clickable ? clickHandlers(latest) : NOT_CLICKABLE), [clickable, latest]);
}

/** An axis label cut to `max` characters (code points, so an emoji or accent pair isn't split) + "…". */
export function truncateLabel(label: string, max = 28): string {
  const chars = Array.from(label);
  return chars.length > max ? `${chars.slice(0, max - 1).join('').trimEnd()}…` : label;
}

/** Each value's share of the total, in whole percent (`null` for a missing value or a zero total). */
export function shares(values: readonly unknown[]): (number | null)[] {
  const nums = values.map((v) => (typeof v === 'number' && Number.isFinite(v) ? v : null));
  const total = nums.reduce<number>((sum, v) => sum + (v ?? 0), 0);
  return nums.map((v) => (v === null || total <= 0 ? null : Math.round((v / total) * 100)));
}

/** A doughnut tooltip line: "Drama: 412 (21%)". */
export function shareLabel(label: string, value: unknown, share: number | null): string {
  return share === null ? `${label}: ${formatNumber(value)}` : `${label}: ${formatNumber(value)} (${share}%)`;
}

/** Tooltip number: integers as-is, others with at most 2 decimals, "—" for a missing value (B26). */
export function formatNumber(raw: unknown): string {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return '—';
  return Number.isInteger(raw) ? raw.toLocaleString() : raw.toLocaleString(undefined, { maximumFractionDigits: 2 });
}
