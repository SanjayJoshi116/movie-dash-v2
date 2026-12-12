import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bucketsExtra, chartTableToCsv, extraTooltipLine, extraTooltipLines, filmsExtra, tableFromChartData, tableFromMatrix, tableFromScatter } from '../../src/components/Charts/chartTable';
import { RATING_BUCKETS } from '../../src/utils/chartBuckets';

test('single series: one row per label, the dataset label as its column', () => {
  const t = tableFromChartData({ labels: ['English', 'French'], datasets: [{ label: 'Movies', data: [12, 3] }] });
  assert.deepEqual(t.columns, ['Category', 'Movies']);
  assert.deepEqual(t.rows, [
    { label: 'English', values: [12], display: ['12'] },
    { label: 'French', values: [3], display: ['3'] },
  ]);
});

test('multi series: one column per dataset; unnamed ones get a series name', () => {
  const t = tableFromChartData({ labels: ['2001'], datasets: [{ label: 'Revenue', data: [5] }, { data: [7] } as never] });
  assert.deepEqual(t.columns, ['Category', 'Revenue', 'Series 2']);
  assert.deepEqual(t.rows[0].values, [5, 7]);
});

test('null values show "—" and stay null', () => {
  const t = tableFromChartData({ labels: ['1990', '1991'], datasets: [{ label: 'Avg', data: [6.5, null] }] });
  assert.deepEqual(t.rows[1], { label: '1991', values: [null], display: ['—'] });
});

test('the formatter is for display only', () => {
  const t = tableFromChartData({ labels: ['Drama'], datasets: [{ label: 'Revenue', data: [1200000000] }] }, () => '$1.2B');
  assert.deepEqual(t.rows[0].display, ['$1.2B']);
  assert.deepEqual(t.rows[0].values, [1200000000]);
});

test('scatter: one row per film with both axis values', () => {
  const t = tableFromScatter({ datasets: [{ data: [{ x: 36110, y: 8.3 }, { x: 50, y: 6 }] }] }, ['Inception', 'Other Film'], 'Vote count', 'Vote average');
  assert.deepEqual(t.columns, ['Movie', 'Vote count', 'Vote average']);
  assert.deepEqual(t.rows[0], { label: 'Inception', values: [36110, 8.3], display: ['36,110', '8.3'] });
  assert.equal(tableFromScatter({ datasets: [{ data: [{ x: 1, y: 2 }] }] }, undefined).rows[0].label, '#1');
});

test('matrix: rows are y labels, columns x labels; missing cells are null', () => {
  const t = tableFromMatrix(
    [{ x: '1990s', y: 'Drama', v: 2 }, { x: '2000s', y: 'Drama', v: 1 }, { x: '2000s', y: 'Comedy', v: 1 }],
    ['1990s', '2000s'], ['Drama', 'Comedy'], (p) => `${p.v} films`,
  );
  assert.deepEqual(t.columns, ['Category', '1990s', '2000s']);
  assert.deepEqual(t.rows[0], { label: 'Drama', values: [2, 1], display: ['2 films', '1 films'] });
  assert.deepEqual(t.rows[1], { label: 'Comedy', values: [null, 1], display: ['—', '1 films'] });
});

test('CSV: raw numbers, blanks for null, text cells formula-guarded and quoted', () => {
  const t = tableFromChartData({ labels: ['=SUM(A1)', 'Lee, Ang'], datasets: [{ label: 'Profit', data: [-5, null] }] });
  assert.equal(chartTableToCsv(t), "Category,Profit\n'=SUM(A1),-5\n\"Lee, Ang\",");
});

test('extras add one column each: raw values for the CSV, formatted for display', () => {
  const t = tableFromChartData(
    { labels: ['Drama', 'Western'], datasets: [{ label: 'Avg Vote', data: [6.5, 7.04] }] },
    undefined,
    [filmsExtra([662, 3]), { label: 'Mean', values: [1500000, null], format: () => '$1.5M' }],
  );
  assert.deepEqual(t.columns, ['Category', 'Avg Vote', 'Films', 'Mean']);
  assert.deepEqual(t.rows[0], { label: 'Drama', values: [6.5, 662, 1500000], display: ['6.5', '662', '$1.5M'] });
  assert.deepEqual(t.rows[1].values, [7.04, 3, null]);
  assert.equal(t.rows[1].display[2], '—');
  assert.equal(chartTableToCsv(t).split('\n')[1], 'Drama,6.5,662,1500000');
});

test('extraTooltipLine: the films wording, the default label form, nothing for a missing value', () => {
  assert.equal(extraTooltipLine(filmsExtra([1, 12, null]), 0), '1 film');
  assert.equal(extraTooltipLine(filmsExtra([1, 1200, null]), 1), '1,200 films');
  assert.equal(extraTooltipLine(filmsExtra([1, 12, null]), 2), null);
  assert.equal(extraTooltipLine({ label: 'Mean', values: [2.5] }, 0), 'Mean: 2.5');
});

test('a text extra: tooltip line as it is, table cell as it is, CSV cell formula-guarded', () => {
  const includes = bucketsExtra(RATING_BUCKETS, 'vote');
  assert.equal(includes.label, 'Includes');
  assert.deepEqual(extraTooltipLines([includes, filmsExtra([3, 1])], 2), ['4.0 to under 6.0']);
  assert.deepEqual(extraTooltipLines([includes, filmsExtra([3, 1])], 0), ['0.0 to under 2.0', '3 films']);

  const data = { labels: ['0–2', '2–4'], datasets: [{ label: 'Movies', data: [3, 1] }] };
  const table = tableFromChartData(data, undefined, [includes]);
  assert.deepEqual(table.columns, ['Category', 'Movies', 'Includes']);
  assert.deepEqual(table.rows[1], { label: '2–4', values: [1, '2.0 to under 4.0'], display: ['1', '2.0 to under 4.0'] });

  // Blank text is no value; a text starting with a formula character is guarded in the CSV.
  const odd = { label: 'Note', values: ['=HYPERLINK(1)', '  '] };
  const oddTable = tableFromChartData(data, undefined, [odd]);
  assert.deepEqual(oddTable.rows[1].display, ['1', '—']);
  assert.equal(extraTooltipLines([odd], 1).length, 0);
  assert.equal(chartTableToCsv(oddTable).split('\n')[1], "0–2,3,'=HYPERLINK(1)");
});
