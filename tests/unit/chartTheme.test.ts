import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  withAlpha, chartInk, SEQUENTIAL_RAMP, rampColor, rampPosition, inkOn,
  CHART_PALETTE, CHART_POSITIVE, CHART_NEGATIVE, OTHER_COLOR,
} from '../../src/utils/chartTheme';
import { THEME } from '../../src/theme/tokens';
import { contrast, parseColour } from './contrast';
import { chroma, deltaE, worstCvd } from './palette';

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

// `chart-palette-validated`: the categorical palette is checked by measurement. palette.ts ports the
// dataviz validator's model (OKLab ΔE ×100, Machado 2009 CVD simulation); this calibration pins it to
// the validator's own numbers for the old palette's worst pairs, so a wrong matrix can't pass everything.
test('palette maths matches the dataviz validator (old palette: plum/sky deutan 1.1, amber/terracotta 6.8)', () => {
  assert.ok(Math.abs(deltaE('#B08BC4', '#6FA8C9', 'deutan') - 1.1) < 0.3, deltaE('#B08BC4', '#6FA8C9', 'deutan').toFixed(2));
  assert.ok(Math.abs(deltaE('#C9A15C', '#D98E73') - 6.8) < 0.3, deltaE('#C9A15C', '#D98E73').toFixed(2));
});

const NORMAL_MIN = 15;
const CVD_MIN = 8;

/** ΔE ≥ NORMAL_MIN with normal vision and ≥ CVD_MIN under the worst colour-vision deficiency. */
function assertDistinct(a: string, b: string): void {
  const normal = deltaE(a, b);
  assert.ok(normal >= NORMAL_MIN, `${a} ↔ ${b}: ΔE ${normal.toFixed(1)} with normal vision (< ${NORMAL_MIN})`);
  const cvd = worstCvd(a, b);
  assert.ok(cvd.deltaE >= CVD_MIN, `${a} ↔ ${b}: ΔE ${cvd.deltaE.toFixed(1)} (${cvd.kind}) (< ${CVD_MIN})`);
}

test('CHART_PALETTE: eight colours; every neighbour pair, last→first included, is distinguishable', () => {
  assert.equal(CHART_PALETTE.length, 8);
  CHART_PALETTE.forEach((colour, i) => assertDistinct(colour, CHART_PALETTE[(i + 1) % CHART_PALETTE.length]));
});

test('CHART_PALETTE: no colour reads as grey (OKLCH chroma ≥ 0.1)', () => {
  for (const colour of CHART_PALETTE) assert.ok(chroma(colour) >= 0.1, `${colour}: chroma ${chroma(colour).toFixed(3)}`);
});

test('CHART_PALETTE: 3:1 on the dark chart background, 2.5:1 on the light one (data tables cover the rest)', () => {
  const floor = { dark: 3, light: 2.5 } as const;
  for (const theme of ['dark', 'light'] as const) {
    const bg = parseColour(THEME[theme].exportBg);
    for (const colour of CHART_PALETTE) {
      const ratio = contrast(parseColour(colour), bg);
      assert.ok(ratio >= floor[theme], `${colour} on ${THEME[theme].exportBg} (${theme}): ${ratio.toFixed(2)}:1 (< ${floor[theme]})`);
    }
  }
});

test('CHART_POSITIVE / CHART_NEGATIVE: palette members that colour-blind readers can tell apart', () => {
  assert.ok(CHART_PALETTE.includes(CHART_POSITIVE) && CHART_PALETTE.includes(CHART_NEGATIVE));
  const cvd = worstCvd(CHART_POSITIVE, CHART_NEGATIVE);
  assert.ok(cvd.deltaE >= CVD_MIN, `${CHART_POSITIVE} ↔ ${CHART_NEGATIVE}: ΔE ${cvd.deltaE.toFixed(1)} (${cvd.kind})`);
});

for (const theme of ['dark', 'light'] as const) {
  test(`OTHER_COLOR (${theme}): unlike every palette colour, visible on its background`, () => {
    const grey = OTHER_COLOR[theme];
    for (const colour of CHART_PALETTE) assertDistinct(grey, colour);
    const ratio = contrast(parseColour(grey), parseColour(THEME[theme].exportBg));
    assert.ok(ratio >= 1.5, `${grey} on ${THEME[theme].exportBg}: ${ratio.toFixed(2)}:1`);
  });
}
