import assert from 'node:assert/strict';
import { withAlpha } from '../../src/utils/chartTheme';

// WCAG contrast helpers shared by the colour tests (themeTokens, statAccents). Not a test file itself
// (no `.test.ts`), so `npm run test:unit` only runs it through its importers.

export type Rgba = [number, number, number, number];

const norm = (value: string) => value.trim().toLowerCase().replace(/\s+/g, ' ');

/** `#RGB`/`#RRGGBB` (through the app's own `withAlpha`) or `rgb()`/`rgba()`. */
export function parseColour(value: string): Rgba {
  const v = norm(value);
  const rgba = /^rgba?\(([^)]+)\)$/.exec(v.startsWith('#') ? withAlpha(v, 1) : v);
  assert.ok(rgba, `can't parse colour ${value}`);
  const [r, g, b, a = 1] = rgba[1].split(',').map(Number);
  return [r, g, b, a];
}

/** Paints `layers` in order (bottom first) over an opaque base. */
export function composite(base: string, ...layers: string[]): Rgba {
  let [r, g, b] = parseColour(base);
  for (const layer of layers) {
    const [lr, lg, lb, a] = parseColour(layer);
    r = lr * a + r * (1 - a);
    g = lg * a + g * (1 - a);
    b = lb * a + b * (1 - a);
  }
  return [r, g, b, 1];
}

function luminance([r, g, b]: Rgba): number {
  const channel = (v: number) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrast(text: Rgba, background: Rgba): number {
  const [hi, lo] = [luminance(text), luminance(background)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
