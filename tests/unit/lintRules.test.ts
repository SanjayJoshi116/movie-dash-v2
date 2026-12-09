// lint-codebase-rules: every mechanical CLAUDE.md rule in eslint.config.mjs fires on a violating
// sample and stays quiet on a compliant one and in its exempt file. Samples are linted through the
// real config with virtual file paths, so a mistyped selector or a glob change that drops a rule
// from a folder fails here instead of silently never firing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ESLint } from 'eslint';

const root = fileURLToPath(new URL('../..', import.meta.url));
const eslint = new ESLint({ cwd: root });

type Rule = 'no-restricted-imports' | 'no-restricted-syntax' | 'no-restricted-globals';

/** Messages of `rule` that `code` gets as if it were the file at `file` (repo-relative). */
async function hits(file: string, code: string, rule: Rule): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath: path.join(root, file) });
  assert.ok(result, `no lint result for ${file}`);
  const fatal = result.messages.find((m) => m.fatal);
  assert.equal(fatal, undefined, `parse error in sample for ${file}: ${fatal?.message}`);
  return result.messages.filter((m) => m.ruleId === rule).map((m) => m.message);
}

async function fires(file: string, code: string, rule: Rule, fragment: string) {
  const messages = await hits(file, code, rule);
  assert.ok(messages.some((m) => m.includes(fragment)), `${rule} should fire on ${file}: ${code}\n got: ${JSON.stringify(messages)}`);
}

async function quiet(file: string, code: string, rule: Rule, fragment?: string) {
  const messages = await hits(file, code, rule);
  const relevant = fragment ? messages.filter((m) => m.includes(fragment)) : messages;
  assert.deepEqual(relevant, [], `${rule} should not fire on ${file}: ${code}`);
}

const PAGE = 'src/pages/Sample.tsx';

test('antd List is banned in src/, other antd imports are fine', async () => {
  await fires(PAGE, "import { List } from 'antd';\nexport const x = List;", 'no-restricted-imports', 'plain-list');
  await fires(PAGE, "import List from 'antd/es/list';\nexport const x = List;", 'no-restricted-imports', 'plain-list');
  await quiet(PAGE, "import { Card } from 'antd';\nexport const x = Card;", 'no-restricted-imports');
});

test('bare React.lazy is banned outside retryableLazy.ts', async () => {
  await fires(PAGE, "import { lazy } from 'react';\nexport const P = lazy(() => import('./P'));", 'no-restricted-imports', 'retryableLazy');
  await fires(PAGE, "import React from 'react';\nexport const P = React.lazy(() => import('./P'));", 'no-restricted-syntax', 'retryableLazy');
  await quiet('src/utils/retryableLazy.ts', "import React, { lazy } from 'react';\nexport const a = lazy;\nexport const P = React.lazy(() => import('./P'));", 'no-restricted-imports');
  await quiet('src/utils/retryableLazy.ts', "import React from 'react';\nexport const P = React.lazy(() => import('./P'));", 'no-restricted-syntax');
  // The exemption covers lazy only: the file still may not import antd List.
  await fires('src/utils/retryableLazy.ts', "import { List } from 'antd';\nexport const x = List;", 'no-restricted-imports', 'plain-list');
});

test('presetFilters in navigate state only in DrilldownContext', async () => {
  const code = "declare const navigate: (to: string, o: object) => void;\ndeclare const presetFilters: object;\nnavigate('/movies', { state: { presetFilters } });";
  await fires(PAGE, code, 'no-restricted-syntax', 'useDrillDown');
  await quiet('src/contexts/DrilldownContext.tsx', code, 'no-restricted-syntax');
  // Exempt from that entry only.
  await fires('src/contexts/DrilldownContext.tsx', "import React from 'react';\nexport const P = React.lazy(() => import('./P'));", 'no-restricted-syntax', 'retryableLazy');
  await quiet(PAGE, "declare const navigate: (to: string, o: object) => void;\nnavigate('/movies', { replace: true, state: null });", 'no-restricted-syntax');
});

test('splitting on a bare comma only in statsHelpers.ts', async () => {
  await fires(PAGE, "export const f = (s: string) => s.split(',');", 'no-restricted-syntax', 'splitNames');
  await fires(PAGE, "export const f = (s: string) => s.split(', ');", 'no-restricted-syntax', 'splitNames');
  await fires(PAGE, "export const f = (s: string) => s.split(/,\\s*/);", 'no-restricted-syntax', 'splitNames');
  await fires(PAGE, "const SEP = ',';\nexport const f = (s: string) => s.split(SEP);", 'no-restricted-syntax', 'splitNames');
  await quiet(PAGE, "export const f = (s: string) => s.split(';');", 'no-restricted-syntax');
  await quiet(PAGE, "export const f = (s: string) => s.split(/\\s+/);", 'no-restricted-syntax');
  await quiet(PAGE, "export const f = (s: string) => s.split('.');", 'no-restricted-syntax');
  await quiet('src/utils/statsHelpers.ts', "export const f = (s: string) => s.split(',');", 'no-restricted-syntax');
});

const ROUTE = 'server/routes/sample.ts';

test('isAxiosError only in server/tmdb.ts', async () => {
  const code = "import axios from 'axios';\nexport const f = (err: unknown) => axios.isAxiosError(err);";
  await fires(ROUTE, code, 'no-restricted-syntax', 'tmdbErrorStatus');
  await quiet('server/tmdb.ts', code, 'no-restricted-syntax');
});

test('global fetch is banned in server code but not in server tests', async () => {
  const code = "export const f = () => fetch('http://127.0.0.1:1/api/health');";
  await fires(ROUTE, code, 'no-restricted-globals', 'axios');
  await quiet('server/__tests__/sample.test.ts', code, 'no-restricted-globals');
});

test('a bare error object passed to console/logger is banned in server code', async () => {
  const pre = "declare const logger: { error(...a: unknown[]): void };\ndeclare const deps: { logger: { warn(...a: unknown[]): void } };\ndeclare function describeError(e: unknown): string;\nexport function f(err: unknown, e: unknown, error: unknown) {\n";
  await fires(ROUTE, `${pre}  logger.error('failed', err);\n}`, 'no-restricted-syntax', 'describeError');
  await fires(ROUTE, `${pre}  console.error(e);\n}`, 'no-restricted-syntax', 'describeError');
  await fires(ROUTE, `${pre}  deps.logger.warn(error);\n}`, 'no-restricted-syntax', 'describeError');
  await fires(ROUTE, `${pre}  console.error(err instanceof Error ? err.message : err);\n}`, 'no-restricted-syntax', 'describeError');
  await fires(ROUTE, `${pre}  logger.error('failed', error || 'unknown');\n}`, 'no-restricted-syntax', 'describeError');
  await quiet(ROUTE, `${pre}  console.error(err instanceof Error ? err.message : describeError(err));\n}`, 'no-restricted-syntax');
  await quiet(ROUTE, `${pre}  logger.error('failed', describeError(err));\n  console.error(describeError(e), describeError(error));\n}`, 'no-restricted-syntax');
  await quiet('server/__tests__/sample.test.ts', `${pre}  console.error(err);\n}`, 'no-restricted-syntax');
});

test('e2e specs: no nth-child or renamed antd classes, and the write-call ban still applies', async () => {
  const pre = "declare const page: { locator(s: string): unknown; request: { post(u: string): unknown } };\ndeclare const x: string;\n";
  await fires('tests/sample.spec.ts', `${pre}page.locator('td:nth-child(2)');`, 'no-restricted-syntax', 'columnCells');
  await fires('tests/sample.spec.ts', `${pre}page.locator(\`.ant-tabs-tabpane \${x}\`);`, 'no-restricted-syntax', 'antd-5');
  await fires('tests/sample.spec.ts', `${pre}page.locator('.ant-tabs-content-holder');`, 'no-restricted-syntax', 'antd-5');
  await fires('tests/sample.spec.ts', `${pre}page.request.post('/api/movies');`, 'no-restricted-syntax', 'must not write the catalogue');
  await quiet('tests/sample.spec.ts', `${pre}page.locator('.ant-select-selection-item');`, 'no-restricted-syntax');
  // helpers.ts implements columnCells() with nth-child.
  await quiet('tests/helpers.ts', `${pre}page.locator('td:nth-child(2)');`, 'no-restricted-syntax', 'columnCells');
});

test('check-no-media fails on @media in a stylesheet, ignoring comments', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'no-media-'));
  try {
    const script = path.join(root, 'scripts', 'check-no-media.mjs');
    const run = () => spawnSync(process.execPath, [script, dir], { cwd: dir, encoding: 'utf8' });
    fs.mkdirSync(path.join(dir, 'nested'));
    fs.writeFileSync(path.join(dir, 'nested', 'a.css'), '/* an @media note\n   spanning lines */\n.a { color: red; }\n');
    assert.equal(run().status, 0);
    fs.appendFileSync(path.join(dir, 'nested', 'a.css'), '@media (max-width: 600px) { .a { color: blue; } }\n');
    const failed = run();
    assert.equal(failed.status, 1);
    assert.match(failed.stderr, /nested[\\/]a\.css:4: @media is not allowed/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
