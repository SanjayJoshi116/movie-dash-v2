import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chartTableToCsv, tableFromChartData, tableFromMatrix, tableFromScatter } from '../../src/components/Charts/chartTable';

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
