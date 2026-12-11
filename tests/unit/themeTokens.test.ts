import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { COUNT_BADGE, FONT_STACK, THEME, type ShellTheme } from '../../src/theme/tokens';
import { composite, contrast, parseColour, type Rgba } from './contrast';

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

// The Movies toolbar's "filters active" dot is THEME[…].accentText on the toolbar gradient
// (--filters-bg): a non-text indicator, so 3:1 against every gradient stop (`movies-revenue-and-view`).
for (const { name, cssSelector } of THEMES) {
  test(`${name}: the Filters dot is at least 3:1 on the toolbar`, () => {
    const toolbar = declaration(ruleBody(css, cssSelector, 'src/index.css'), '--filters-bg', `src/index.css ${cssSelector}`);
    const stops = toolbar.match(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b/g) ?? [];
    assert.ok(stops.length > 0, `no colour stops in --filters-bg (${name}): ${toolbar}`);
    for (const stop of stops) {
      const ratio = contrast(parseColour(THEME[name].accentText), parseColour(stop));
      assert.ok(ratio >= 3, `${name} dot on ${stop}: ${ratio.toFixed(2)}:1`);
    }
  });
}

test('FONT_STACK is index.css body font-family (charts, antd and the page use one font)', () => {
  // Quotes normalised too: CSS may quote with either kind.
  const q = (v: string) => norm(v).replace(/"/g, "'");
  assert.equal(q(declaration(ruleBody(css, 'body', 'index.css'), 'font-family', 'index.css body')), q(FONT_STACK));
});
