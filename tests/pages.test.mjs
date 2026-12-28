/** What the pages say must be true of the checker, and they must fit together. */
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { ListChecker } from '../public/js/checklist.js';
import { Names } from '../public/js/engine.js';
import { PLAN } from '../public/js/plan.js';

const ROOT = fileURLToPath(new URL('../public/', import.meta.url));
const SITE = 'https://rebound-ai.com';
const read = (path) => readFileSync(join(ROOT, path), 'utf8');
const PAGES = readdirSync(ROOT, { recursive: true })
  .filter((path) => path.endsWith('.html') && path !== 'studio/preview.html')
  .map((path) => [path, read(path)]);
const REDIRECTED = read('_redirects').split('\n').map((line) => line.split(/\s+/)[0]);
const checker = new ListChecker(Names.parse(read('data/names.txt')));
const text = (html) =>
  html
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .trim();
const verdict = (avoided, entry) =>
  checker.check(`Caprylyl Glycol, ${entry}, Sodium Chloride`, [avoided]).verdict;

function exists(path) {
  if (path.startsWith('/s/')) return path === '/s/sample';
  const file = join(ROOT, path);
  return path.endsWith('/')
    ? existsSync(join(file, 'index.html'))
    : /\.\w+$/.test(path)
      ? existsSync(file)
      : existsSync(`${file}.html`);
}

test('all pages have the same header and footer', () => {
  const frame = (html) =>
    [/<header class="site-head">.*?<\/header>/s, /<footer class="site-foot">.*?<\/footer>/s].map(
      (part) => part.exec(html)?.[0].replace(' aria-current="page"', ''),
    );
  const home = frame(read('index.html'));
  assert.ok(home.every(Boolean));
  for (const [path, html] of PAGES) assert.deepEqual(frame(html), home, path);
});

test('every page has one title, one heading and its own description', () => {
  const seen = new Set();
  for (const [path, html] of PAGES) {
    for (const tag of [/<title>[^<]+<\/title>/g, /<meta name="description" content="[^"]+">/g]) {
      const found = html.match(tag) ?? [];
      assert.equal(found.length, 1, `${path} ${tag}`);
      assert.ok(!seen.has(found[0]), `${path} repeats ${found[0]}`);
      seen.add(found[0]);
    }
    if (path !== 'studio/edit/index.html') assert.equal(html.match(/<h1/g)?.length, 1, path);
  }
});

test('links and files inside the site exist', () => {
  for (const [path, html] of PAGES)
    for (const [, address] of html.matchAll(/(?:href|src|action|content)="(\/[^"]*|https:\/\/rebound-ai\.com[^"]*)"/g)) {
      const target = address.replace(SITE, '').split(/[?#]/)[0] || '/';
      assert.ok(exists(target), `${path} links to ${address}`);
      assert.ok(!REDIRECTED.includes(target), `${path} links to ${address}, which has moved`);
    }
});

test('the sitemap lists every page that search engines may show', () => {
  const listed = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url);
  const own = PAGES.filter(([, html]) => !html.includes('content="noindex"')).map(
    ([, html]) => /<link rel="canonical" href="([^"]+)"/.exec(html)?.[1],
  );
  assert.deepEqual(listed.toSorted(), own.toSorted());
});

test('the checker finds what the tables on the pages say', () => {
  let rows = 0;
  for (const [path, html] of PAGES)
    for (const [, avoided, printed] of html.matchAll(
      /<tr><th scope="row">(.*?)<\/th><td><mark>(.*?)<\/mark>/g,
    )) {
      rows++;
      assert.equal(verdict(text(avoided), text(printed)), 'avoid', `${path}: ${avoided}`);
    }
  assert.ok(rows > 10);
});

test('the pages state the price and the trial that apply', () => {
  for (const path of ['studio/index.html', 'terms-of-service.html']) {
    const html = read(path);
    for (const [, amount] of html.matchAll(/\$(\d+)/g))
      assert.ok([PLAN.monthly, PLAN.yearly].includes(Number(amount)), `${path}: $${amount}`);
    assert.ok(html.includes(`${PLAN.trialDays} days`) && html.includes(`${PLAN.keptDays} days`), path);
    assert.ok(html.includes(`$${PLAN.monthly} a month`) && html.includes(`$${PLAN.yearly} a year`), path);
  }
  assert.ok(read('privacy-policy.html').includes(`${PLAN.keptDays} days`));
});

const GUIDES = {
  fragrance: {
    avoid: 'Parfum, Perfume',
    // Pointed out as related, because not everyone who avoids fragrance avoids these.
    close: 'Aroma, Linalool, Limonene, Citronellol, Geraniol, Coumarin, Lavandula Angustifolia Oil, Lavender Oil, Lemon Oil, Peppermint Oil, Flavor, Benzyl Alcohol',
    not: 'Citric Acid, Linoleic Acid, Sodium Benzoate',
  },
  'formaldehyde-releasers': {
    avoid: 'DMDM Hydantoin, Quaternium-15, Imidazolidinyl Urea, Diazolidinyl Urea, 2-Bromo-2-Nitropropane-1;3-Diol, Bronopol, 5-Bromo-5-Nitro-1;3-Dioxane, Sodium Hydroxymethylglycinate, Methenamine, Methylene Glycol, Formalin',
    not: 'Urea, Hydroxyethyl Urea, Quaternium-18, Polyquaternium-10, Silicone Quaternium-15',
  },
  methylisothiazolinone: {
    avoid: 'Methylisothiazolinone, Methylchloroisothiazolinone, Benzisothiazolinone, Octylisothiazolinone',
    not: 'Methylparaben, Methylpropanediol',
  },
  parabens: {
    avoid: 'Methylparaben, Propylparaben, Butylparaben, Ethylparaben, Methyl Paraben, Propyl Paraben, Sodium Methylparaben, Isobutylparaben, Isopropylparaben, Benzylparaben',
    not: 'Phenoxyethanol, Benzyl Alcohol, Sodium Benzoate, Potassium Sorbate, PABA',
  },
  sulfates: {
    avoid: 'Sodium Lauryl Sulfate, Sodium Laureth Sulfate, Ammonium Laureth Sulfate, Sodium Coco-Sulfate, TEA-Lauryl Sulfate, Sodium Myreth Sulfate, Sodium Trideceth Sulfate, Sodium C12-13 Pareth Sulfate, Sodium Dodecyl Sulfate, Sodium Lauryl Ether Sulfate',
    not: 'Sodium Chloride, Magnesium Sulfate, Sodium Sulfate, Barium Sulfate, Behentrimonium Methosulfate, Sodium C14-16 Olefin Sulfonate, Sodium Lauryl Sulfoacetate, Disodium Laureth Sulfosuccinate',
  },
  silicones: {
    avoid: 'Dimethicone, Dimethiconol, Cyclopentasiloxane, Dimethicone/Vinyl Dimethicone Crosspolymer, Silicone Quaternium-18, Polysilicone-11, Amodimethicone, Phenyl Trimethicone, PEG-12 Dimethicone, Trimethylsiloxysilicate, Polymethylsilsesquioxane, Cyclotetrasiloxane',
    not: 'Cetyl Alcohol, Stearyl Alcohol, Cetearyl Alcohol, Silica, Magnesium Aluminum Silicate, Alpha-Damascone, Pinus Sylvestris Cone Extract',
  },
};

for (const [slug, { avoid, close = '', not }] of Object.entries(GUIDES))
  test(`the checker agrees with the guide on ${slug}`, () => {
    const html = read(`guides/${slug}.html`);
    const group = /href="\/#avoid=([^"]+)"/.exec(html)[1];
    const names = (list) => list.split(', ').filter(Boolean).map((name) => name.replaceAll(';', ','));
    for (const name of names(avoid)) assert.equal(verdict(group, name), 'avoid', name);
    for (const name of names(close)) assert.equal(verdict(group, name), 'check', name);
    for (const name of names(not)) assert.equal(verdict(group, name), 'clear', name);
  });

test('scripts put content on pages only through h() and fill()', () => {
  // The browser's own functions print "false" for a part that a condition left out.
  for (const name of readdirSync(join(ROOT, 'js')))
    if (name.endsWith('.js') && name !== 'dom.js')
      assert.doesNotMatch(read(`js/${name}`), /replaceChildren\([^)]/, name);
});
