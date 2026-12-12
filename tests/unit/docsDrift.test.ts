// The README's mechanical facts, checked against the files they describe (release-routine-checks):
// the `npm run` scripts it names, its version badges, its Node.js line, and the environment
// variables it documents versus the ones the server reads and `.env.example` lists. Test counts and
// the folder tree are deliberately not checked (they're kept in one place / kept short instead).
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const read = (file: string) => readFileSync(path.join(ROOT, file), 'utf8').replace(/\r\n/g, '\n');

const readme = read('README.md');
const pkg = JSON.parse(read('package.json')) as {
  scripts: Record<string, string>;
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
  engines: { node: string };
};

/** Badge label (as in the shields.io URL, decoded) → the package it describes. */
const BADGE_PACKAGES: Record<string, string> = { React: 'react', TypeScript: 'typescript', 'Ant Design': 'antd' };

/**
 * Variables that are legitimately not in all three places, with the reason. Keep it short.
 * NODE_ENV: set by `server:prod`'s --production flag or the host; `.env.example` explains it in a
 * comment but deliberately has no NODE_ENV= line (setting it in .env would make dev serve a stale dist/).
 */
const ENV_EXCEPTIONS: Record<string, string> = {
  NODE_ENV: 'set by --production or the host, deliberately not a .env setting',
};

/** The README's `npm run <script>` mentions. */
function readmeScripts(text: string): string[] {
  return [...new Set([...text.matchAll(/npm run ([a-z][\w:-]*)/g)].map((m) => m[1]!))];
}

/** shields.io static badges: label and version, e.g. ['TypeScript', '6.0']. */
function badges(text: string): [label: string, version: string][] {
  return [...text.matchAll(/img\.shields\.io\/badge\/([^-)]+)-([\d.]+)-/g)].map((m) => [decodeURIComponent(m[1]!), m[2]!]);
}

/** The variable names in the README's environment table (rows starting `| \`NAME\` |`). */
function readmeEnvTable(text: string): string[] {
  const start = text.indexOf('| Variable | Default | Purpose |');
  if (start === -1) return [];
  const rows: string[] = [];
  for (const line of text.slice(start).split('\n').slice(2)) {
    const m = /^\| `([A-Z][A-Z0-9_]*)` \|/.exec(line);
    if (!m) break;
    rows.push(m[1]!);
  }
  return rows;
}

/** Names `.env.example` sets or shows commented out (`NAME=` or `# NAME=` at the start of a line). */
function envExampleNames(text: string): string[] {
  return [...text.matchAll(/^#? ?([A-Z][A-Z0-9_]*)=/gm)].map((m) => m[1]!);
}

/** `process.env.NAME` / `process.env['NAME']` reads in the given sources. */
function envReads(sources: readonly string[]): string[] {
  const names = sources.flatMap((src) => [...src.matchAll(/process\.env(?:\.([A-Z][A-Z0-9_]*)|\[['"]([A-Z][A-Z0-9_]*)['"]\])/g)].map((m) => (m[1] ?? m[2])!));
  return [...new Set(names)];
}

function serverSources(dir = path.join(ROOT, 'server')): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) return ['__tests__', 'dist', 'node_modules'].includes(e.name) ? [] : serverSources(full);
    return e.name.endsWith('.ts') && !e.name.endsWith('.d.ts') ? [readFileSync(full, 'utf8')] : [];
  });
}

const sorted = (xs: Iterable<string>) => [...new Set(xs)].sort();

describe('README drift', () => {
  // spec: dev-quality-gates | Script renamed
  it('names only scripts that package.json defines', () => {
    const named = readmeScripts(readme);
    assert.ok(named.length > 0, 'no `npm run` found in README');
    const missing = named.filter((s) => !(s in pkg.scripts));
    assert.deepEqual(missing, [], `README names scripts package.json lacks: ${missing.join(', ')}`);
  });

  it('badge versions match package.json', () => {
    const found = badges(readme).filter(([label]) => label in BADGE_PACKAGES);
    assert.ok(found.length > 0, 'no version badges found in README');
    for (const [label, version] of found) {
      const name = BADGE_PACKAGES[label]!;
      const declared = (pkg.dependencies[name] ?? pkg.devDependencies[name] ?? '').replace(/^[\^~>=<]+/, '');
      assert.ok(declared, `${label} badge: ${name} is not in package.json`);
      assert.ok(`${declared}.`.startsWith(`${version}.`), `${label} badge says ${version}, package.json has ${declared}`);
    }
  });

  // spec: dev-quality-gates | Node bump
  it('states the Node.js version engines.node requires', () => {
    const engine = /^>=\s*(\d+)\.(\d+)/.exec(pkg.engines.node);
    assert.ok(engine, `unexpected engines.node: ${pkg.engines.node}`);
    const lines = [...readme.matchAll(/Requires \*\*Node\.js ([\d.]+)\+\*\*/g)].map((m) => m[1]);
    assert.ok(lines.length > 0, 'no "Requires **Node.js X+**" line in README');
    for (const stated of lines) assert.equal(stated, `${engine[1]}.${engine[2]}`, `README says Node.js ${stated}+, engines.node is ${pkg.engines.node}`);
  });

  // spec: dev-quality-gates | New server variable
  it('documents every server variable in README and .env.example, and nothing else', () => {
    const table = readmeEnvTable(readme);
    assert.ok(table.length > 0, 'could not find the README environment table (| Variable | Default | Purpose |)');
    const example = envExampleNames(read('.env.example'));
    const server = envReads(serverSources());
    const all = sorted([...table, ...example, ...server]).filter((n) => !(n in ENV_EXCEPTIONS));
    const problems = all.flatMap((name) => [
      table.includes(name) ? [] : [`${name}: missing from the README environment table`],
      example.includes(name) ? [] : [`${name}: missing from .env.example`],
      server.includes(name) ? [] : [`${name}: documented but never read by the server`],
    ].flat());
    assert.deepEqual(problems, []);
  });
});

describe('README drift helpers', () => {
  it('parse what they claim to', () => {
    assert.deepEqual(readmeScripts('run `npm run dev` then `npm run test:e2e`.'), ['dev', 'test:e2e']);
    assert.deepEqual(badges('![A](https://img.shields.io/badge/Ant%20Design-6.7-1677ff)'), [['Ant Design', '6.7']]);
    assert.deepEqual(readmeEnvTable('| Variable | Default | Purpose |\n|---|---|---|\n| `PORT` | `5000` | x |\n| `HOST` | y | z |\n\nafter'), ['PORT', 'HOST']);
    assert.deepEqual(envExampleNames('KEY=\n# Optional\n# PORT=5000\n# not THIS=1\n'), ['KEY', 'PORT']);
    assert.deepEqual(envReads(["const a = process.env.PORT; const b = process.env['HOST'];"]), ['PORT', 'HOST']);
  });
});
