import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { ActiveElement, ChartEvent } from 'chart.js';
import { chartHint, clickHandlers, formatNumber, NOT_CLICKABLE, shareLabel, shares, truncateLabel } from '../../src/components/Charts/chartHelpers';

test('formatNumber: integers print without decimals (B26)', () => {
  assert.equal(formatNumber(23), (23).toLocaleString());
  assert.equal(formatNumber(1234), (1234).toLocaleString());
});

test('formatNumber: other numbers keep at most 2 decimals', () => {
  assert.equal(formatNumber(7.5), (7.5).toLocaleString());
  assert.equal(formatNumber(8.519), (8.52).toLocaleString());
});

test('formatNumber: missing or non-numeric values show a dash instead of throwing', () => {
  assert.equal(formatNumber(null), '—');
  assert.equal(formatNumber(undefined), '—');
  assert.equal(formatNumber(NaN), '—');
  assert.equal(formatNumber('12'), '—');
});

// A stand-in canvas: only style.setProperty('cursor', …) is used.
const fakeHover = () => {
  const style = { cursor: 'pointer', setProperty(_: string, v: string) { style.cursor = v; } };
  return { style, evt: { native: { target: { style } } } as unknown as ChartEvent };
};

test('NOT_CLICKABLE.onHover clears a pointer cursor left by an earlier clickable state (B183)', () => {
  const { style, evt } = fakeHover();
  NOT_CLICKABLE.onHover(evt);
  assert.equal(style.cursor, '');
});

test('clickHandlers.onHover: pointer over a clickable element, default elsewhere', () => {
  const handlers = clickHandlers({ current: { onElementClick: () => {}, isClickable: (i) => i !== 1 } });
  const { style, evt } = fakeHover();
  handlers.onHover(evt, [{ index: 0 }] as unknown as ActiveElement[]);
  assert.equal(style.cursor, 'pointer');
  handlers.onHover(evt, [{ index: 1 }] as unknown as ActiveElement[]);
  assert.equal(style.cursor, 'default');
});

test('chartHint: every element kind, action and input', () => {
  const nouns = ['bar', 'point', 'segment', 'cell'] as const;
  for (const noun of nouns) {
    assert.equal(chartHint(noun, 'drill', false), `Click a ${noun} to see those movies`);
    assert.equal(chartHint(noun, 'drill', true), `Tap a ${noun} twice to see those movies`);
    assert.equal(chartHint(noun, 'film', false), `Click a ${noun} to open the film`);
    assert.equal(chartHint(noun, 'film', true), `Tap a ${noun} twice to open the film`);
  }
});

// A click on element `index` (null = on no element) through `handlers`.
const tap = (handlers: ReturnType<typeof clickHandlers>, index: number | null) =>
  handlers.onClick({} as ChartEvent, (index === null ? [] : [{ index }]) as unknown as ActiveElement[]);

test('clickHandlers: a mouse click acts at once', () => {
  const clicked: number[] = [];
  const handlers = clickHandlers({ current: { onElementClick: (i) => clicked.push(i) } }, () => 'mouse');
  tap(handlers, 2);
  assert.deepEqual(clicked, [2]);
});

test('clickHandlers: on touch the first tap arms, a second tap on the same element acts', () => {
  const clicked: number[] = [];
  const handlers = clickHandlers({ current: { onElementClick: (i) => clicked.push(i) } }, () => 'touch');
  tap(handlers, 2);
  assert.deepEqual(clicked, []);
  tap(handlers, 2);
  assert.deepEqual(clicked, [2]);
  // Acting disarms: the next tap only arms again.
  tap(handlers, 2);
  assert.deepEqual(clicked, [2]);
});

test('clickHandlers: on touch another element re-arms and a tap on no element disarms', () => {
  const clicked: number[] = [];
  const handlers = clickHandlers({ current: { onElementClick: (i) => clicked.push(i) } }, () => 'touch');
  tap(handlers, 1);
  tap(handlers, 3);
  assert.deepEqual(clicked, []);
  tap(handlers, null);
  tap(handlers, 3);
  assert.deepEqual(clicked, []);
  tap(handlers, 3);
  assert.deepEqual(clicked, [3]);
});

test('clickHandlers: a hover over no element disarms', () => {
  const clicked: number[] = [];
  const handlers = clickHandlers({ current: { onElementClick: (i) => clicked.push(i) } }, () => 'touch');
  tap(handlers, 1);
  handlers.onHover(fakeHover().evt, []);
  tap(handlers, 1);
  assert.deepEqual(clicked, []);
});

test('clickHandlers: an element isClickable rejects never arms nor acts', () => {
  const clicked: number[] = [];
  const handlers = clickHandlers({ current: { onElementClick: (i) => clicked.push(i), isClickable: (i) => i !== 0 } }, () => 'touch');
  tap(handlers, 0);
  tap(handlers, 0);
  assert.deepEqual(clicked, []);
});

test('truncateLabel: 28 characters at most, "…" when cut, emoji kept whole', () => {
  assert.equal(truncateLabel('Short name'), 'Short name');
  const exact = 'x'.repeat(28);
  assert.equal(truncateLabel(exact), exact);
  const long = 'The Lord of the Rings: The Return of the King';
  const cut = truncateLabel(long);
  assert.equal(Array.from(cut).length <= 28, true);
  assert.ok(cut.endsWith('…'));
  assert.ok(long.startsWith(cut.slice(0, -1)));
  assert.equal(truncateLabel('🎬'.repeat(30), 5), '🎬🎬🎬🎬…');
});

test('shares and shareLabel: whole percent of the total, "Other" included', () => {
  assert.deepEqual(shares([412, 1548]), [21, 79]);
  assert.deepEqual(shares([1, null, 3]), [25, null, 75]);
  assert.deepEqual(shares([0, 0]), [null, null]);
  assert.equal(shareLabel('Drama', 412, 21), 'Drama: 412 (21%)');
  assert.equal(shareLabel('Drama', 412, null), 'Drama: 412');
});
