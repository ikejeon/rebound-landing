import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ListChecker } from '../public/js/checklist.js';
import { Names, words } from '../public/js/engine.js';
import { NAMES, PLANTS } from '../public/js/everyday.js';
import { listItems } from '../public/js/list-items.js';
import { LIMITS } from '../public/js/studio-config.js';
import { summarize } from '../public/js/summary.js';

const names = Names.parse(readFileSync(new URL('../public/data/names.txt', import.meta.url), 'utf8'));
const checker = new ListChecker(names);

/** The label entries that a list flags, by the name on the list. */
function flagged(label, ...list) {
  const result = checker.check(label, list);
  return Object.fromEntries(
    result.findings
      .filter((finding) => finding.kind !== 'unknown')
      .map((f) => [f.avoided, [f.kind, ...f.entries.map((i) => result.ingredients[i].raw)]]),
  );
}

test('everyday names find what labels print instead', () => {
  assert.deepEqual(
    flagged(
      'Water, Zea Mays (Corn) Oil, Ethylhexyl Palmitate, Gossypium Hirsutum Seed Oil, Glycerin',
      'Corn oil',
      'Octyl palmitate',
      'Cotton seed oil',
      'Coconut oil',
    ),
    {
      'Corn oil': ['conflict', 'Zea Mays (Corn) Oil'],
      'Octyl palmitate': ['conflict', 'Ethylhexyl Palmitate'],
      'Cotton seed oil': ['conflict', 'Gossypium Hirsutum Seed Oil'],
    },
  );
});

test('a word on a list covers every name with that word', () => {
  assert.deepEqual(
    flagged(
      'Water, Laminaria Digitata Extract, Chondrus Crispus Extract, Cocos Nucifera Fruit Extract',
      'Laminaria',
      'Red algae',
      'Seaweed',
      'Coconut',
    ),
    {
      Laminaria: ['conflict', 'Laminaria Digitata Extract'],
      'Red algae': ['conflict', 'Chondrus Crispus Extract'],
      Seaweed: ['conflict', 'Laminaria Digitata Extract', 'Chondrus Crispus Extract'],
      Coconut: ['conflict', 'Cocos Nucifera Fruit Extract'],
    },
  );
});

test('a combination counts only when all of it is listed', () => {
  const both = 'Cetearyl Alcohol + Ceteareth 20';
  assert.deepEqual(flagged('Water, Ceteareth-20, Mica, Cetearyl Alcohol', both), {
    [both]: ['conflict', 'Ceteareth-20', 'Cetearyl Alcohol'],
  });
  assert.deepEqual(flagged('Water, Cetearyl Alcohol', both), {});
});

test('colors are told apart by their numbers', () => {
  assert.deepEqual(
    flagged('Mica, D&C Red No. 17, Red 30 Lake', 'D & C Red # 17', 'D & C Red # 21', 'D & C Red # 30'),
    {
      'D & C Red # 17': ['conflict', 'D&C Red No. 17'],
      'D & C Red # 30': ['conflict', 'Red 30 Lake'],
    },
  );
  assert.deepEqual(flagged('Mica, D&C Orange No. 5', 'Orange'), {});
});

test('a misspelled entry is found by the name that labels print', () => {
  assert.deepEqual(flagged('Water, Ethylhexyl Palmitat', 'Octyl palmitate'), {
    'Octyl palmitate': ['possible', 'Ethylhexyl Palmitat'],
  });
});

test('a name that no label uses is reported, not passed over', () => {
  assert.equal(checker.describe('Corn oil').kind, 'words');
  assert.equal(checker.describe('Parabens').kind, 'group');
  assert.equal(checker.describe('Shea butter').kind, 'ingredient');
  assert.equal(checker.describe('1-acetoxyhexadecane').kind, 'unknown');
  assert.equal(checker.describe('Isopropyl myristrate').suggestion, 'Isopropyl Myristate');
  assert.equal(checker.check('Water, Mica', ['1-acetoxyhexadecane']).findings[0].kind, 'unknown');
  assert.deepEqual(checker.check('Water, Mica', ['Corn oil']).findings, []);
});

test('avoiding formaldehyde finds the preservatives that release it', () => {
  const result = checker.check('Water, Glycerin, DMDM Hydantoin', ['Formaldehyde']);
  assert.equal(result.verdict, 'avoid');
  assert.equal(result.findings[0].how, 'group');
});

test('every everyday name leads to names that labels print', () => {
  for (const [name, labels] of Object.entries(NAMES))
    for (const label of labels) assert.ok(names.identify(label), `${name}: ${label}`);
  // Labels use these too, but the names data has the ingredient only by another name.
  const newer = new Set([
    'aleurites moluccana',
    'cinnamomum verum',
    'citrus limonum',
    'eugenia caryophyllata',
    'persea americana',
    'salvia rosmarinus',
    'soya',
  ]);
  for (const [plant, botanical] of Object.entries(PLANTS)) {
    assert.ok(checker.describe(plant).count > 0, plant);
    for (const stem of botanical)
      assert.equal(checker.known(null, [words(stem)]).length > 0, !newer.has(stem), `${plant}: ${stem}`);
  }
});

test('a long list is checked without a noticeable wait', () => {
  const list = names.ingredients.filter((_, i) => i % 60 === 0).map((i) => i.name);
  const label = names.ingredients.filter((_, i) => i % 500 === 7).map((i) => i.name).join(', ');
  checker.check(label, list);
  const started = performance.now();
  checker.check(label, list);
  assert.ok(performance.now() - started < 2000);
});

test('two names of one ingredient on a list are both remembered', () => {
  const { found } = summarize(checker.check('Water, Parfum', ['Fragrance', 'Parfum', 'Glycerin']));
  assert.equal(found.length, 1);
  const [{ avoided, also }] = found[0].reasons;
  assert.deepEqual([avoided, also], ['Fragrance', ['Parfum']]);
});

test('a group that is too long for one name becomes its members', () => {
  const short = 'Formaldehyde releasers (DMDM hydantoin, quaternium-15, imidazolidinyl urea, diazolidinyl urea, bronopol)';
  const long = short.replace(')', ', methenamine, sodium hydroxymethylglycinate, 1,2-hexanediol, benzylhemiformal, 5-bromo-5-nitro-1,3-dioxane)');
  assert.deepEqual(listItems(short), [short]);
  const items = listItems(`Shea butter\n2. ${long}`);
  assert.equal(items.length, 12);
  assert.ok(items.includes('Formaldehyde releasers') && items.includes('1,2-hexanediol'));
  for (const list of [listItems(short), items]) {
    assert.ok(list.every((name) => name.length <= LIMITS.itemName));
    assert.equal(checker.check('Water, DMDM Hydantoin', list).verdict, 'avoid');
  }
});

test('foods that labels can hide are never called clear', () => {
  const eaten = ['Milk', 'Eggs', 'Fish', 'Shellfish', 'Crustaceans', 'Tree nuts', 'Peanuts', 'Wheat', 'Soybeans', 'Sesame', 'Seafood', 'Bovine'];
  for (const food of eaten) {
    const { found, broad, unknown } = summarize(checker.check('Water, Collagen, Glycerin', [food]));
    assert.ok(found.length || broad.length || unknown.length, food);
  }
  assert.equal(checker.check('Water, Glucosamine HCl', ['Shellfish']).verdict, 'avoid');
});
