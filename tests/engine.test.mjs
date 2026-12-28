import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { Names, splitIngredients } from '../public/js/engine.js';
import { Checker } from '../public/js/avoid.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const names = Names.parse(read('../public/data/names.txt'));
const checker = new Checker(names);

test('labels are read as the Rebound API reads them', () => {
  const recorded = JSON.parse(read('recorded-results.json'));
  assert.equal(names.version, recorded.version);
  assert.ok(recorded.cases.length > 100);
  for (const expected of recorded.cases) {
    const result = checker.check(expected.label, expected.avoid);
    assert.deepEqual(
      {
        ingredients: result.ingredients.map(({ raw, id }) => ({ raw, id })),
        unresolved: result.unresolved,
        suggestions: result.suggestions.map(({ index, raw, name }) => ({
          tokenIndex: index,
          raw,
          proposedName: name,
        })),
        findings: result.findings.map(({ kind, detail }) => ({ kind, detail })),
      },
      {
        ingredients: expected.ingredients,
        unresolved: expected.unresolved,
        suggestions: expected.suggestions,
        findings: expected.findings,
      },
      expected.label,
    );
  }
});

test('the verdict says what was found and what could not be checked', () => {
  const verdict = (label, ...avoided) => checker.check(label, avoided).verdict;
  assert.equal(verdict('Water, Methylparaben', 'parabens'), 'avoid');
  assert.equal(verdict('Water, Cetearyl Alcohol', 'alcohol'), 'check');
  assert.equal(verdict('Water, Fragranse', 'fragrance'), 'check');
  assert.equal(verdict('Water, Mystery Complex', 'fragrance'), 'partial');
  assert.equal(verdict('Water, Glycerin', 'my old cream'), 'partial');
  assert.equal(verdict('Water, Glycerin', 'fragrance'), 'clear');
  assert.equal(verdict('Water, Glycerin'), 'none');
});

test('findings point at the entries they are about', () => {
  const label = 'Water, Methylparaben, Glycerin, Propylparaben';
  assert.deepEqual(checker.check(label, ['parabens']).findings[0].entries, [1, 3]);
  assert.deepEqual(checker.check('Aqua, Water', ['water']).findings[0].entries, [0, 1]);
});

test('names are offered while someone types', () => {
  assert.equal(names.suggest('fragr')[0], 'Fragrance');
  assert.deepEqual(names.suggest('f'), []);
});

test('long or repeated text does not hang the page', () => {
  for (const part of [' ', '.', '( ', 'a/', 'a - ', '1,', '[+/- ', 'ingredients/', 'ab ', 'x\n']) {
    const started = performance.now();
    names.read('Water' + part.repeat(12000 / part.length) + 'Mica');
    assert.ok(performance.now() - started < 5000, JSON.stringify(part));
  }
});

test('a comma inside a number belongs to the name', () => {
  assert.deepEqual(splitIngredients('Water, 1,2-Hexanediol, Mica'), ['Water', '1,2-Hexanediol', 'Mica']);
});
