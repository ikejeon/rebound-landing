import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isCorrection, report } from '../public/js/report.js';

const product = (i, more = {}) => ({
  name: `Night cream ${i} 🌙`,
  title: 'Breakouts',
  text: 'Water, Glycerin, Cocos Nucifera Oil, '.repeat(8),
  answer: 'Has 2 ingredients on the list',
  found: ['Cocos Nucifera Oil: Another name for “Coconut oil”, which is on the list.', 'Algae Extract: It is on the list.'],
  unread: [],
  ...more,
});

test('a message has everything when it fits', () => {
  const text = report([product(1, { unknown: ['Mystery blend'] })], 'Fern & Clay', false);
  assert.match(text, /^I checked a product with the list of Fern & Clay\./);
  assert.match(text, /1\. Night cream 1 🌙\nHas 2 ingredients on the list\.\n- Cocos/);
  assert.match(text, /\nNot compared, from your list: Mystery blend\nIngredients: Water, Glycerin/);
});

test('a long routine keeps every product and its answer, and says what is missing', () => {
  for (const count of [8, 12]) {
    const products = Array.from({ length: count }, (_, i) => product(i + 1));
    const text = report(products, 'Fern & Clay', true, 1700);
    assert.ok(text.length <= 1700, `${text.length}`);
    for (const { name } of products) assert.ok(text.includes(`${name} (Breakouts)\nHas 2`), name);
    assert.equal(/Some details didn’t fit in this message\.$/.test(text), count > 8);
  }
  const many = report(Array.from({ length: 40 }, (_, i) => product(i + 1)), 'Fern & Clay', false, 1700);
  const shown = many.match(/^\d+\. /gm).length;
  assert.ok(many.includes(`And ${40 - shown} more.`));
  // Half an emoji can't be put into a link.
  for (let most = 200; most < 1700; most += 7)
    encodeURIComponent(report([product(1), product(2), product(3)], 'Fern & Clay', false, most));
});

test('a typo that was fixed is the same product, and another label is not', () => {
  const label = 'Water, Glycerin, Coco Nucifera Oil, Mica';
  assert.equal(isCorrection(label, 'Water, Glycerin, Cocos Nucifera Oil, Mica'), true);
  assert.equal(isCorrection(label, label + ', Talc'), true);
  assert.equal(isCorrection(label, 'Water, Niacinamide, Zinc PCA, Mica'), false);
  assert.equal(isCorrection('Water, Glycerin', 'Petrolatum, Glycerin'), false);
});
