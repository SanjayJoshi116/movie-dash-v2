import { defineConfig } from 'eslint/config';
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import unusedImports from 'eslint-plugin-unused-imports';

// Mechanical CLAUDE.md rules (lint-codebase-rules). Each entry's message carries the reason. In flat
// config a later block that sets the same rule *replaces* its options for the files it matches, so
// a file exempt from one entry gets a block re-listing all the others (see `pick`), and spec files
// re-list the e2e write-call ban alongside their own selector bans. tests/unit/lintRules.test.ts
// checks that every entry fires on a violating sample and stays quiet where it's exempt.

/** The values of `entries` for every key not in `omit`. */
const without = (entries, ...omit) => Object.entries(entries).filter(([k]) => !omit.includes(k)).map(([, v]) => v);
/** `['error', ...entries]` for every key of `entries` not in `omit`. */
const pick = (entries, ...omit) => ['error', ...without(entries, ...omit)];

const LIST_MESSAGE = 'antd List is deprecated in v6 and removed in v7: use a <ul className="plain-list"> list (index.css).';
const LAZY_MESSAGE = 'Use retryableLazy() (src/utils/retryableLazy.ts): a bare React.lazy never retries a failed chunk download.';

const SRC_IMPORTS = {
  antdList: {
    name: 'antd',
    importNames: ['List'],
    message: LIST_MESSAGE,
  },
  antdListPath: {
    name: 'antd/es/list',
    message: LIST_MESSAGE,
  },
  reactLazy: {
    name: 'react',
    importNames: ['lazy'],
    message: LAZY_MESSAGE,
  },
};
const srcImports = (...omit) => ['error', { paths: without(SRC_IMPORTS, ...omit) }];

const SRC_SYNTAX = {
  presetFilters: {
    selector: "CallExpression[callee.name='navigate'] Property[key.name='presetFilters']",
    message: 'Drill-downs go through useDrillDown() (src/contexts/DrilldownContext.tsx), which also applies the Stats year scope.',
  },
  reactLazy: {
    selector: "CallExpression[callee.object.name='React'][callee.property.name='lazy'], CallExpression[callee.name='lazy']",
    message: LAZY_MESSAGE,
  },
  // A string/regex separator containing a comma, or any non-literal separator (a variable or
  // template could hold one, and lint can't tell): B236.
  commaSplit: {
    selector: [
      "CallExpression[callee.property.name='split'][arguments.0.value=/,/]",
      "CallExpression[callee.property.name='split'][arguments.0.regex.pattern=/,/]",
      "CallExpression[callee.property.name='split'][arguments.length>0]:not([arguments.0.type='Literal'])",
    ].join(', '),
    message: "Read comma-joined cells with splitNames() (src/utils/statsHelpers.ts): it trims and drops blanks. Other splits need a literal, comma-free separator.",
  },
};

const SERVER_SYNTAX = {
  isAxiosError: {
    selector: "MemberExpression[property.name='isAxiosError']",
    message: 'Check TMDB failures with tmdbErrorStatus(err): createTmdbClient only throws TmdbRequestError (a raw AxiosError carries api_key).',
  },
  bareErrorLog: {
    // A direct argument, or a branch of a conditional/logical argument (`x ? err.message : err`, B235).
    selector: [
      "CallExpression[callee.object.name=/^(console|logger)$/]",
      "CallExpression[callee.object.property.name='logger']",
    ].flatMap((call) => [
      `${call} > Identifier.arguments[name=/^(err|error|e)$/]`,
      `${call} > ConditionalExpression.arguments > Identifier:matches(.consequent, .alternate)[name=/^(err|error|e)$/]`,
      `${call} > LogicalExpression.arguments > Identifier:matches(.left, .right)[name=/^(err|error|e)$/]`,
    ]).join(', '),
    message: 'Log describeError(err), not the error object: printing a raw axios error exposes the TMDB api_key.',
  },
};
const SERVER_GLOBALS = ['error', {
  name: 'fetch',
  message: "Outbound HTTP goes through axios (server/tmdb.ts): undici's fetch was TLS-reset by AV/proxy HTTPS inspection on Windows.",
}];

// page.request / request.<write>(): API calls aren't routed, so the guard can't see them.
// Matches dot access (request.post) and computed access with a string (request['post']).
const E2E_WRITE_CALLS = {
  selector: [
    "MemberExpression[object.property.name='request'][property.name=/^(post|put|patch|delete|fetch)$/]",
    "MemberExpression[object.name='request'][property.name=/^(post|put|patch|delete|fetch)$/]",
    "MemberExpression[object.property.name='request'][computed=true][property.value=/^(post|put|patch|delete|fetch)$/]",
    "MemberExpression[object.name='request'][computed=true][property.value=/^(post|put|patch|delete|fetch)$/]",
  ].join(', '),
  message: 'e2e must not write the catalogue: API write calls skip the route guard. Mock with page.route instead.',
};
const SPEC_BANNED = '/nth-child|\\.ant-tabs-tabpane|\\.ant-tabs-content-holder/';
const SPEC_SELECTORS = {
  selector: `Literal[value=${SPEC_BANNED}], TemplateElement[value.raw=${SPEC_BANNED}]`,
  message: 'No nth-child selectors (use columnCells() from tests/helpers.ts) and no antd-5 class names (antd 6 renamed .ant-tabs-tabpane/.ant-tabs-content-holder): prefer role queries.',
};

export default defineConfig(
  {
    ignores: [
      'dist/**',
      'server/dist/**',
      'playwright-report/**',
      'test-results/**',
      'coverage/**',
      'src/movies.csv',
      'public/**',
      '.claude/**',
      // Gitignored throwaway scripts/specs/configs (ESLint doesn't read .gitignore).
      '**/*.tmp.*',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: {
      globals: globals.browser,
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
      'unused-imports': unusedImports,
    },
    rules: {
      ...reactHooks.configs['recommended-latest'].rules,
      'react-refresh/only-export-components': 'warn',
      'no-restricted-imports': srcImports(),
      'no-restricted-syntax': pick(SRC_SYNTAX),
      '@typescript-eslint/no-unused-vars': 'off',
      'unused-imports/no-unused-imports': 'error',
      'unused-imports/no-unused-vars': [
        'warn',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
  {
    files: [
      'server/**/*.ts',
      'vite.config.ts',
      'playwright.config.ts',
      'tests/**/*.ts',
      'scripts/**/*.mjs',
      'scripts/**/*.ts',
    ],
    languageOptions: {
      globals: globals.node,
    },
    plugins: {
      'unused-imports': unusedImports,
    },
    rules: {
      '@typescript-eslint/no-unused-vars': 'off',
      'unused-imports/no-unused-imports': 'error',
      'unused-imports/no-unused-vars': [
        'warn',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
  {
    // e2e safety rules (CLAUDE.md): specs must get test/expect from tests/helpers.ts, whose page
    // fixture blocks writes to the real src/movies.csv; types from @playwright/test are fine.
    files: ['tests/**/*.spec.ts'],
    rules: {
      '@typescript-eslint/no-restricted-imports': ['error', {
        paths: [{
          name: '@playwright/test',
          allowTypeImports: true,
          message: "Import test/expect from './helpers' — its fixture blocks writes to the real CSV.",
        }],
      }],
    },
  },
  {
    files: ['tests/**/*.ts'],
    rules: {
      'no-restricted-properties': ['error', {
        property: 'waitForTimeout',
        message: 'No fixed sleeps: use web-first assertions (expect(...).toHaveCount, expect.poll, ...).',
      }, {
        property: 'newContext',
        message: "A new browser context skips tests/helpers.ts's write guard: use the test's own context/page.",
      }, {
        object: 'browser',
        property: 'newPage',
        message: "browser.newPage() opens a new, unguarded context: use page.context().newPage() instead.",
      }],
      'no-restricted-syntax': ['error', E2E_WRITE_CALLS],
    },
  },
  // Exemptions: each file re-lists every src entry except the one it implements.
  {
    files: ['src/contexts/DrilldownContext.tsx'],
    rules: { 'no-restricted-syntax': pick(SRC_SYNTAX, 'presetFilters') },
  },
  {
    files: ['src/utils/retryableLazy.ts'],
    rules: {
      'no-restricted-imports': srcImports('reactLazy'),
      'no-restricted-syntax': pick(SRC_SYNTAX, 'reactLazy'),
    },
  },
  {
    files: ['src/utils/statsHelpers.ts'],
    rules: { 'no-restricted-syntax': pick(SRC_SYNTAX, 'commaSplit') },
  },
  {
    // Server code, not its tests (which call their test servers with fetch).
    files: ['server/**/*.ts'],
    ignores: ['server/__tests__/**'],
    rules: {
      'no-restricted-syntax': pick(SERVER_SYNTAX),
      'no-restricted-globals': SERVER_GLOBALS,
    },
  },
  {
    files: ['server/tmdb.ts'],
    rules: { 'no-restricted-syntax': pick(SERVER_SYNTAX, 'isAxiosError') },
  },
  {
    // Spec files only: tests/helpers.ts implements columnCells() with nth-child.
    files: ['tests/**/*.spec.ts'],
    rules: { 'no-restricted-syntax': ['error', E2E_WRITE_CALLS, SPEC_SELECTORS] },
  },
);
