import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ListChecker } from '../public/js/checklist.js';
import { Names } from '../public/js/engine.js';
import { summarize } from '../public/js/summary.js';

const checker = new ListChecker(
  Names.parse(readFileSync(new URL('../public/data/names.txt', import.meta.url), 'utf8')),
);
const summary = (label, ...list) => summarize(checker.check(label, list));

test('each entry is listed once, with every name on the list that covers it', () => {
  const { found, label } = summary(
    'Water, Zea Mays (Corn) Oil, Mica, Zea Mays (Corn) Oil',
    'Corn',
    'Corn oil',
    'Parabens',
  );
  assert.deepEqual(
    found.map((entry) => [entry.text, entry.kind, entry.reasons.map((r) => r.avoided)]),
    [['Zea Mays (Corn) Oil', 'avoid', ['Corn', 'Corn oil']]],
  );
  assert.deepEqual(
    label.map((entry) => entry.mark),
    [null, 'avoid', null, 'avoid'],
  );
});

test('what is certain comes first and hides what is only possible', () => {
  const { found, label } = summary(
    'Cetearyl Alcohol, Alcohol Denat., Methylparaben, Mystery Complex',
    'Alcohol',
    'Parabens',
    'Cetearyl Alcohol',
  );
  assert.deepEqual(
    found.map((entry) => [entry.text, entry.kind, entry.reasons.map((r) => r.how)]),
    [
      ['Cetearyl Alcohol', 'avoid', ['same']],
      ['Methylparaben', 'avoid', ['group']],
      ['Alcohol Denat.', 'check', ['relative']],
    ],
  );
  assert.deepEqual(
    label.map((entry) => [entry.mark, entry.number]),
    [
      ['avoid', 1],
      ['check', 3],
      ['avoid', 2],
      ['unread', null],
    ],
  );
});

test('an everyday name says which label name it means', () => {
  const [entry] = summary('Water, Ethylhexyl Palmitat', 'Octyl palmitate').found;
  assert.equal(entry.kind, 'check');
  assert.deepEqual(
    [entry.reasons[0].how, entry.reasons[0].avoided, entry.reasons[0].meant],
    ['misread', 'Octyl palmitate', 'Ethylhexyl Palmitate'],
  );
  assert.equal(summary('Ethylhexyl Palmitate', 'Octyl palmitate').found[0].reasons[0].how, 'alias');
  assert.equal(summary('Zea Mays Starch', 'Corn').found[0].reasons[0].how, 'words');
});

test('unread entries carry a suggestion, and unknown names on the list are reported', () => {
  const { unread, unknown, found } = summary('Water, Glycerln, Mystery Complex', 'Zorblax');
  assert.deepEqual(unread, [
    { text: 'Glycerln', suggestion: 'Glycerin' },
    { text: 'Mystery Complex', suggestion: null },
  ]);
  assert.deepEqual(unknown, ['Zorblax']);
  assert.deepEqual(found, []);
});
