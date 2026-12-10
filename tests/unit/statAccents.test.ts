import { test } from 'node:test';
import assert from 'node:assert/strict';
import { THEME } from '../../src/theme/tokens';
import { STAT_ACCENTS, statValueColor, withAlpha, type StatAccent } from '../../src/utils/chartTheme';
import { composite, contrast, parseColour } from './contrast';

// Stat and metric card values are painted in an accent colour (StatCard, OverviewTab's MetricGroupCard).
// axe can't judge text on the translucent glass (B244), so the ratio is checked here: every value
// colour reaches 4.5:1 on its card in both themes, on the plain glass and on the hero card's tint.

const accents = Object.keys(STAT_ACCENTS) as StatAccent[];

for (const name of ['dark', 'light'] as const) {
  const t = THEME[name];
  for (const accent of accents) {
    const text = statValueColor(accent, name === 'dark');
    const surfaces: Array<[string, ReturnType<typeof composite>]> = [
      ['card', composite(t.exportBg, t.glassBg)],
      ['hero card', composite(t.exportBg, t.glassBg, withAlpha(accent, 0.08))],
    ];
    for (const [surface, background] of surfaces) {
      test(`${name}: ${accent} value (${text}) on the ${surface} is at least 4.5:1`, () => {
        const ratio = contrast(parseColour(text), background);
        assert.ok(ratio >= 4.5, `${name} ${accent} → ${text} on the ${surface}: ${ratio.toFixed(2)}:1`);
      });
    }
  }
}

test('dark keeps the bright accent, light uses its shade', () => {
  for (const accent of accents) {
    assert.equal(statValueColor(accent, true), accent);
    assert.equal(statValueColor(accent, false), STAT_ACCENTS[accent]);
  }
});
