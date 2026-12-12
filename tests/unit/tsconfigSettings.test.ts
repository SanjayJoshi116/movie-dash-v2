// typescript-tighten: the compiler settings each project keeps, and a server build that includes its
// files by pattern. The files are read with TypeScript's own parser: two of them carry comments, and
// parsing resolves `extends` (server/tsconfig.test.json inherits from server/tsconfig.json).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const posix = (p: string) => p.split('\\').join('/');

function parse(file: string): { options: ts.CompilerOptions; fileNames: string[]; include: unknown } {
  const path = join(ROOT, file);
  const read = ts.readConfigFile(path, ts.sys.readFile);
  assert.ok(!read.error, `${file}: ${read.error && ts.flattenDiagnosticMessageText(read.error.messageText, '\n')}`);
  const parsed = ts.parseJsonConfigFileContent(read.config, ts.sys, dirname(path), undefined, path);
  return { options: parsed.options, fileNames: parsed.fileNames.map((f) => posix(relative(ROOT, f))), include: read.config.include };
}

const EXPECTED: Record<string, Partial<ts.CompilerOptions>> = {
  'tsconfig.json': { target: ts.ScriptTarget.ES2022, noImplicitOverride: true, verbatimModuleSyntax: true },
  'tsconfig.node.json': { target: ts.ScriptTarget.ES2022, noImplicitOverride: true, verbatimModuleSyntax: true },
  'server/tsconfig.json': { target: ts.ScriptTarget.ES2023, noImplicitOverride: true, noUncheckedIndexedAccess: true },
  'server/tsconfig.test.json': { noImplicitOverride: true, noUncheckedIndexedAccess: false },
};

// spec: dev-quality-gates | A setting is dropped
// spec: dev-quality-gates | Override without its marker
// spec: dev-quality-gates | Unchecked read in server code
for (const [file, expected] of Object.entries(EXPECTED)) {
  test(`${file} keeps its compiler settings`, () => {
    const { options } = parse(file);
    for (const [key, value] of Object.entries(expected)) {
      assert.equal(options[key], value, `${file}: ${key} should be ${String(value)}`);
    }
  });
}

/** Every server source file on disk: `server/**\/*.ts` outside `__tests__` and `dist`. */
function serverSources(dir = join(ROOT, 'server')): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const path = join(dir, e.name);
    if (e.isDirectory()) return e.name === '__tests__' || e.name === 'dist' || e.name === 'node_modules' ? [] : serverSources(path);
    return e.name.endsWith('.ts') && !e.name.endsWith('.d.ts') ? [posix(relative(ROOT, path))] : [];
  });
}

// spec: dev-quality-gates | New server module
test('the server build includes every server source file by pattern, none by name', () => {
  const { fileNames, include } = parse('server/tsconfig.json');
  assert.ok(Array.isArray(include), 'server/tsconfig.json has an include list');
  const named = (include as string[]).filter((p) => !p.includes('*'));
  assert.deepEqual(named, [], 'include patterns, not single files');
  const sources = serverSources();
  assert.ok(sources.length >= 10, `expected the server's files, found ${sources.length}`);
  const missing = sources.filter((f) => !fileNames.includes(f));
  assert.deepEqual(missing, [], 'server files the include patterns miss');
});
