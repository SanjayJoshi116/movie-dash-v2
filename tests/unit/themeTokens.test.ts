import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { COUNT_BADGE, THEME, type ShellTheme } from '../../src/theme/tokens';
import { withAlpha } from '../../src/utils/chartTheme';

// The shell's colours are defined once in src/theme/tokens.ts. index.css and index.html can't import it,
// so they repeat some values; these tests fail when a copy drifts (the cause of B203/B209/B210/B230/B244)
// and check the shell's text colours keep 4.5:1, which axe can't judge on the translucent glass surfaces.

const css = readFileSync(new URL('../../src/index.css', import.meta.url), 'utf8');
const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');

const norm = (value: string) => value.trim().toLowerCase().replace(/\s+/g, ' ');

/** The body of the first rule whose selector is exactly `selector`. */
function ruleBody(source: string, selector: string, file: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = new RegExp(`(^|\\n)\\s*${escaped}\\s*\\{([^}]*)\\}`).exec(source);
  assert.ok(match, `${file}: no "${selector} { … }" rule`);
  return match[2];
}

function declaration(body: string, property: string, where: string): string {
  const escaped = property.replace(/[-]/g, '\\-');
  const match = new RegExp(`(^|[\\s;{])${escaped}\\s*:\\s*([^;]+);`).exec(body);
  assert.ok(match, `${where}: ${property} not found`);
  return norm(match[2].replace(/\/\*[\s\S]*?\*\//g, ''));
}

const THEMES: Array<{ name: 'dark' | 'light'; cssSelector: string; htmlSelector: string }> = [
  { name: 'dark', cssSelector: ':root', htmlSelector: 'html' },
  { name: 'light', cssSelector: '[data-theme="light"]', htmlSelector: "html[data-theme='light']" },
];

const CSS_VARIABLES: Array<[string, keyof ShellTheme]> = [
  ['--export-bg', 'exportBg'],
  ['--accent-text', 'accentText'],
  ['--text-primary', 'textPrimary'],
  ['--glass-bg', 'glassBg'],
];

for (const { name, cssSelector, htmlSelector } of THEMES) {
  test(`index.css ${cssSelector} variables equal THEME.${name}`, () => {
    const body = ruleBody(css, cssSelector, 'src/index.css');
    for (const [variable, key] of CSS_VARIABLES) {
      assert.equal(declaration(body, variable, `src/index.css ${cssSelector}`), norm(THEME[name][key]), `${variable} (${name}) differs from THEME.${name}.${key}`);
    }
  });

  test(`index.html pre-paint background equals THEME.${name}.exportBg`, () => {
    const body = ruleBody(html, htmlSelector, 'index.html');
    assert.equal(declaration(body, 'background', `index.html ${htmlSelector}`), norm(THEME[name].exportBg), `index.html ${htmlSelector} background differs from THEME.${name}.exportBg`);
  });
}

// ── Contrast ────────────────────────────────────────────────────────────────

type Rgba = [number, number, number, number];

/** `#RGB`/`#RRGGBB` (through the app's own `withAlpha`) or `rgb()`/`rgba()`. */
function parseColour(value: string): Rgba {
  const v = norm(value);
  const rgba = /^rgba?\(([^)]+)\)$/.exec(v.startsWith('#') ? withAlpha(v, 1) : v);
  assert.ok(rgba, `can't parse colour ${value}`);
  const [r, g, b, a = 1] = rgba[1].split(',').map(Number);
  return [r, g, b, a];
}

/** Paints `layers` in order (bottom first) over an opaque base. */
function composite(base: string, ...layers: string[]): Rgba {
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

function contrast(text: Rgba, background: Rgba): number {
  const [hi, lo] = [luminance(text), luminance(background)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

test('contrast helper matches known WCAG ratios', () => {
  assert.equal(contrast(parseColour('#000'), parseColour('#fff')).toFixed(1), '21.0');
  assert.equal(contrast(parseColour('#777'), parseColour('#fff')).toFixed(2), '4.48');
});

for (const name of ['dark', 'light'] as const) {
  const t = THEME[name];
  const page = composite(t.exportBg);
  // The TopBar count: --accent-text on the accent tint, on the glass surface, on the page (B244).
  const badge = composite(t.exportBg, t.glassBg, COUNT_BADGE.bg);
  const pairs: Array<[string, string, Rgba]> = [
    ['textPrimary on the page', t.textPrimary, page],
    ['accentText on the page', t.accentText, page],
    ['accentText on the count badge', t.accentText, badge],
  ];
  for (const [label, text, background] of pairs) {
    test(`${name}: ${label} is at least 4.5:1`, () => {
      const ratio = contrast(parseColour(text), background);
      assert.ok(ratio >= 4.5, `${name} ${label}: ${ratio.toFixed(2)}:1 (${text})`);
    });
  }
}
