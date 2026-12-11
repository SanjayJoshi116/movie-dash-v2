import { test } from 'node:test';
import assert from 'node:assert/strict';
import { withAlpha, chartInk, SEQUENTIAL_RAMP, rampColor, rampPosition, inkOn } from '../../src/utils/chartTheme';
import { THEME } from '../../src/theme/tokens';
import { contrast, parseColour } from './contrast';

test('withAlpha: #RRGGBB', () => {
  assert.equal(withAlpha('#7C93E0', 0.5), 'rgba(124, 147, 224, 0.5)');
});

test('withAlpha: #RGB expands each digit', () => {
  assert.equal(withAlpha('#fff', 0.8), 'rgba(255, 255, 255, 0.8)');
  assert.equal(withAlpha('#0a3', 1), 'rgba(0, 170, 51, 1)');
});

test('withAlpha: rejects other formats (B150)', () => {
  assert.throws(() => withAlpha('#7C93E0FF', 0.5), TypeError);
  assert.throws(() => withAlpha('red', 0.5), TypeError);
});

test('chartInk: one complete set per theme', () => {
  const dark = chartInk(true);
  const light = chartInk(false);
  assert.deepEqual(Object.keys(dark).sort(), Object.keys(light).sort());
  assert.notEqual(dark.text, light.text);
  for (const value of [...Object.values(dark), ...Object.values(light)]) assert.match(value, /^rgba\(/);
});

// `chart-readability`: the sequential ramp moves one way, away from each theme's page background.
for (const theme of ['dark', 'light'] as const) {
  test(`SEQUENTIAL_RAMP (${theme}): contrast with the background rises step by step, from 1.3:1 to 3:1+`, () => {
    const bg = parseColour(THEME[theme].exportBg);
    const ratios = SEQUENTIAL_RAMP[theme].map((c) => contrast(parseColour(c), bg));
    assert.equal(ratios.length, 7);
    ratios.slice(1).forEach((r, i) => assert.ok(r > ratios[i], `step ${i + 1} (${r.toFixed(2)}) ≤ step ${i} (${ratios[i].toFixed(2)})`));
    assert.ok(ratios[0] >= 1.3, `first step ${ratios[0].toFixed(2)}:1`);
    assert.ok(ratios[ratios.length - 1] >= 3, `last step ${ratios[ratios.length - 1].toFixed(2)}:1`);
  });

  test(`inkOn (${theme}): every ramp step's value text has 4.5:1`, () => {
    for (const step of SEQUENTIAL_RAMP[theme]) {
      const ratio = contrast(parseColour(inkOn(step)), parseColour(step));
      assert.ok(ratio >= 4.5, `${inkOn(step)} on ${step}: ${ratio.toFixed(2)}:1`);
    }
  });
}

test('rampColor: ends map to the first and last step, values are clamped', () => {
  for (const isDark of [true, false]) {
    const steps = SEQUENTIAL_RAMP[isDark ? 'dark' : 'light'];
    assert.equal(rampColor(0, isDark), steps[0]);
    assert.equal(rampColor(1, isDark), steps[6]);
    assert.equal(rampColor(0.5, isDark), steps[3]);
    assert.equal(rampColor(-1, isDark), steps[0]);
    assert.equal(rampColor(2, isDark), steps[6]);
    assert.equal(rampColor(NaN, isDark), steps[0]);
  }
});

test('rampPosition: lowest shown value → 0, highest → 1, all equal → 1', () => {
  assert.equal(rampPosition(1, 1, 120), 0);
  assert.equal(rampPosition(120, 1, 120), 1);
  assert.equal(rampPosition(5, 5, 5), 1);
});
