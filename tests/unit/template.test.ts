// The committed starter catalogue (public/movies.template.csv) is a clean example of what the app
// writes: canonical value format, fictional ids outside TMDB's range, no external URLs.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { splitCsvLine as cells } from './fixtures';

const TEMPLATE = new URL('../../public/movies.template.csv', import.meta.url);

const lines = readFileSync(TEMPLATE, 'utf8').replace(/\r\n/g, '\n').split('\n').filter((l) => l !== '');
const header = cells(lines[0] ?? '');
const rows = lines.slice(1).map((line) => {
  const values = cells(line);
  return Object.fromEntries(header.map((h, i) => [h, values[i] ?? ''])) as Record<string, string>;
});

describe('starter template', () => {
  it('has sample rows, each as wide as the header', () => {
    assert.ok(rows.length > 0);
    for (const line of lines.slice(1)) assert.equal(cells(line).length, header.length, line);
  });

  // spec: catalog-data-format | Template keywords use the import's format
  it('stores keywords as ", "-joined names', () => {
    for (const row of rows) {
      const keywords = row['Keywords/Tags'] ?? '';
      assert.ok(keywords.includes(', '), `${row.Name}: ${keywords}`);
      for (const name of keywords.split(', ')) assert.equal(name, name.trim(), `${row.Name}: "${name}"`);
      assert.ok(!keywords.split(', ').includes(''), `${row.Name}: blank keyword`);
    }
  });

  // spec: catalog-data-format | Sample rows don't claim real films
  it('uses fictional ids from 9000001 up', () => {
    for (const row of rows) {
      assert.match(row['Movie ID'] ?? '', /^\d+$/, String(row.Name));
      assert.ok(Number(row['Movie ID']) >= 9_000_001, `${row.Name}: ${row['Movie ID']}`);
    }
  });

  // spec: catalog-data-format | Template causes no network requests
  it('holds no external URLs', () => {
    for (const row of rows) {
      for (const [column, value] of Object.entries(row)) assert.doesNotMatch(value, /https?:|www\./i, `${row.Name} / ${column}`);
    }
  });
});
