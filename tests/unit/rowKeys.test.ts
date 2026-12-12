import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assignRowKeys, rowKey, selectionAfterChange, selectionKeys } from '../../src/utils/rowKeys';
import { movie } from './fixtures';

const rowsOf = (...ids: string[]) => assignRowKeys(ids.map((id) => movie({ 'Movie ID': id })));

test('row keys are the ids, with later repeats of an id numbered (B310)', () => {
  assert.deepEqual(rowsOf('77', '5', '77', '77').map(rowKey), ['77', '5', '77#2', '77#3']);
});

test('a catalogue without repeats keys every row by its id, and an unassigned row is its id', () => {
  assert.deepEqual(rowsOf('1', '2', '3').map(rowKey), ['1', '2', '3']);
  assert.equal(rowKey(movie({ 'Movie ID': '9' })), '9');
});

test('a generated key skips a real id and a key already given', () => {
  const keys = rowsOf('77', '77', '77#2', '77#3', '77').map(rowKey);
  assert.deepEqual(keys, ['77', '77#4', '77#2', '77#3', '77#5']);
  assert.equal(new Set(keys).size, keys.length);
  // A repeat of a real "77#2" id doesn't take the key a repeat of 77 needs, nor the reverse.
  const mixed = rowsOf('77#2', '77', '77', '77#2').map(rowKey);
  assert.equal(new Set(mixed).size, mixed.length);
});

test('a selected id ticks every row repeating it; an id with no shown row keeps its key', () => {
  const rows = rowsOf('77', '5', '77');
  assert.deepEqual(selectionKeys(['77'], rows), ['77', '77#2']);
  assert.deepEqual(selectionKeys(['5', 'gone'], rows), ['5', 'gone']);
});

test('ticking a repeat selects its id; unticking either row unselects the id', () => {
  const rows = rowsOf('77', '5', '77');
  assert.deepEqual(selectionAfterChange([], rows, ['77#2']), ['77']);
  assert.deepEqual(selectionAfterChange(['77', '5'], rows, ['77', '5']), ['5']); // the repeat unticked
  assert.deepEqual(selectionAfterChange(['77'], rows, ['77#2']), []); // the first row unticked
  assert.deepEqual(selectionAfterChange([], rows, ['77', '5', '77#2']), ['77', '5']); // select all
  assert.deepEqual(selectionAfterChange(['5', 'gone'], rows, ['gone']), ['gone']);
});
