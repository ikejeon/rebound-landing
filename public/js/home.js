/** The free checker: people compare a label with a list of their own, which stays in the browser. */
import { ask, NO_CHECKER } from './ask.js';
import { $, copy, fill, h, memory, plural } from './dom.js';
import { showResult } from './result-view.js';
import { LIMITS } from './studio-config.js';

const SAVED = 'rebound-avoid';
const MOST = 100;
const EXAMPLE =
  'Water (Aqua), Glycerin, Sodium Laureth Sulfate, Cocamidopropyl Betaine, Ethylhexyl Palmitate, ' +
  'Butyrospermum Parkii (Shea) Butter, Cetearyl Alcohol, Dimethicone, Parfum, DMDM Hydantoin, ' +
  'Xanthan Gum, Citric Acid';

const form = $('#check');
const label = $('#label');
const result = $('#result');
const problem = $('.problem', form);
const chips = $('#avoid-chips');
const entry = $('#avoid-name');
const presets = [...chips.querySelectorAll('[aria-pressed]')];
let avoided = [];

const same = (a, b) => a.toLowerCase() === b.toLowerCase();

function show() {
  for (const chip of presets)
    chip.setAttribute('aria-pressed', avoided.some((name) => same(name, chip.value)));
  for (const item of chips.querySelectorAll('.own-item')) item.remove();
  for (const name of avoided.filter((name) => !presets.some((chip) => same(name, chip.value))))
    chips.append(
      h(
        'li',
        { class: 'own-item' },
        h(
          'button',
          { type: 'button', class: 'chip own', 'aria-label': `Remove ${name}`, onclick: () => remove(name) },
          name,
        ),
      ),
    );
  $('#avoid-count').textContent = avoided.length
    ? `${plural(avoided.length, 'name')} on your list. It’s kept in this browser.`
    : 'Pick some, or add your own.';
  $('#share').hidden = !avoided.length;
}

function change(names) {
  avoided = names.slice(0, MOST);
  memory.set(SAVED, avoided);
  show();
  // An answer about another list would mislead.
  if (!result.hidden && label.value.trim()) check(false);
}

function add(names) {
  const fresh = names.map((name) => name.trim().slice(0, LIMITS.itemName).trim()).filter(Boolean);
  change([...avoided, ...fresh.filter((name, i) =>
    ![...avoided, ...fresh.slice(0, i)].some((other) => same(other, name)))]);
}

function remove(name) {
  change(avoided.filter((other) => !same(other, name)));
  entry.focus();
}

function complain(text) {
  problem.textContent = text;
  problem.hidden = !text;
}

async function check(move = true) {
  complain('');
  if (!label.value.trim()) {
    complain('Paste the ingredients of a product first.');
    label.focus();
    return;
  }
  if (!avoided.length) {
    complain('Pick at least one ingredient that you avoid.');
    chips.querySelector('button').focus();
    return;
  }
  const button = $('button[type=submit]', form);
  button.disabled = true;
  try {
    const summary = await ask('check', { label: label.value, list: avoided });
    if (!summary.label.length) {
      result.hidden = true;
      complain('There are no ingredient names in this text.');
      return;
    }
    const again = h('button', { type: 'button', class: 'button quiet', onclick: another }, 'Check another product');
    showResult(result, summary, { own: true, listSize: avoided.length, onCorrect: correct, actions: [again], move });
  } catch {
    complain(NO_CHECKER);
  } finally {
    button.disabled = false;
  }
}

function correct(text, suggestion) {
  label.value = label.value.includes(text) ? label.value.replace(text, suggestion) : label.value;
  check(false);
}

function another() {
  label.value = '';
  result.hidden = true;
  label.focus();
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  check();
});
$('#example').addEventListener('click', () => {
  label.value = EXAMPLE;
  if (!avoided.length) add(['Sulfates', 'Fragrance', 'Shea butter']);
  check();
});
for (const chip of presets)
  chip.addEventListener('click', () =>
    avoided.some((name) => same(name, chip.value))
      ? change(avoided.filter((name) => !same(name, chip.value)))
      : add([chip.value]),
  );
$('#avoid-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const text = entry.value;
  if (!text.trim()) return;
  entry.value = '';
  add(await ask('items', { text }).catch(() => text.split(/[,;\n]/)));
});
entry.addEventListener('input', async () => {
  const typed = entry.value;
  const names = typed.trim().length < 2 ? [] : await ask('suggest', { typed }).catch(() => []);
  if (entry.value === typed)
    fill($('#names'), names.map((name) => h('option', { value: name })));
});
$('#share').addEventListener('click', ({ target }) =>
  copy(`${location.origin}/#${new URLSearchParams(avoided.map((name) => ['avoid', name]))}`, target),
);

// A link can bring a list, as those in the guides do: #avoid=Parabens&avoid=1,2-Hexanediol. What
// follows the # isn't sent to the server.
const brought = new URLSearchParams(location.hash.slice(1)).getAll('avoid');
const saved = memory.get(SAVED);
avoided = Array.isArray(saved) ? saved.filter((name) => typeof name === 'string').slice(0, MOST) : [];
if (brought.length) {
  add(brought);
  history.replaceState(null, '', location.pathname);
}
show();
// The names are downloaded before they are needed.
ask('ready').catch(() => {});
