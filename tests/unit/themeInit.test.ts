import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { nextThemeSetting, resolveTheme, type ThemeSetting } from '../../src/theme/resolveTheme';

// public/theme-init.js paints the theme before the app loads; ThemeContext then applies resolveTheme().
// They must pick the same theme in every case, or the page flips theme as React mounts.

const script = readFileSync(new URL('../../public/theme-init.js', import.meta.url), 'utf8');

const BLOCKED = Symbol('storage blocked');
const SAVED: (string | null | typeof BLOCKED)[] = ['dark', 'light', null, 'blue', BLOCKED];
const OS: (boolean | null)[] = [true, false, null]; // null = matchMedia throws

/** Runs theme-init.js against fake storage / matchMedia and returns the data-theme it set. */
function runInitScript(saved: string | null | typeof BLOCKED, osDark: boolean | null): string | undefined {
  let applied: string | undefined;
  runInNewContext(script, {
    localStorage: {
      getItem: () => {
        if (saved === BLOCKED) throw new Error('SecurityError');
        return saved;
      },
    },
    window: {
      matchMedia: () => {
        if (osDark === null) throw new Error('no matchMedia');
        return { matches: osDark };
      },
    },
    document: {
      documentElement: {
        setAttribute: (name: string, value: string) => { if (name === 'data-theme') applied = value; },
      },
    },
  });
  return applied;
}

test('theme-init.js picks the same theme as resolveTheme in every case', () => {
  for (const saved of SAVED) {
    for (const osDark of OS) {
      const expected = resolveTheme(saved === BLOCKED ? null : saved, osDark);
      const label = `saved=${String(saved === BLOCKED ? 'blocked' : saved)} osDark=${String(osDark)}`;
      assert.equal(runInitScript(saved, osDark), expected, label);
    }
  }
});

test('resolveTheme: a saved choice wins, else the OS, else dark', () => {
  assert.equal(resolveTheme('light', true), 'light');
  assert.equal(resolveTheme('dark', false), 'dark');
  assert.equal(resolveTheme(null, false), 'light');
  assert.equal(resolveTheme('blue', true), 'dark');
  assert.equal(resolveTheme(undefined, null), 'dark');
});

test('nextThemeSetting cycles system → opposite of the OS → the OS theme → system', () => {
  const cycle = (os: 'dark' | 'light') => {
    const seen: ThemeSetting[] = [];
    let setting: ThemeSetting = 'system';
    for (let i = 0; i < 3; i++) {
      setting = nextThemeSetting(setting, os);
      seen.push(setting);
    }
    return seen;
  };
  assert.deepEqual(cycle('dark'), ['light', 'dark', 'system']);
  assert.deepEqual(cycle('light'), ['dark', 'light', 'system']);
});
