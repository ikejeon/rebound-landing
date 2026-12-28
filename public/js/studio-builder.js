/** The form in which a studio makes its page, with a preview beside it. */
import { ask, NO_CHECKER } from './ask.js';
import { $, fill, h, listed, plural } from './dom.js';
import { ACCENTS, LIMITS, readConfig } from './studio-config.js';

const WAIT = 350;

const FORM = `
<div class="builder-parts">
<section class="part">
<h2>Your list</h2>
<div class="chips" id="lists" role="group" aria-label="Lists on your page"></div>
<div class="paper">
<label class="paper-title" for="list-items">Ingredients clients should avoid</label>
<textarea id="list-items" rows="9" autocapitalize="off" autocomplete="off" spellcheck="false" placeholder="Coconut oil&#10;Octyl palmitate&#10;Algae extract&#10;…"></textarea>
</div>
<p class="small">One per line or separated by commas. Copy it from a document, a spreadsheet or your website. <button class="link-button" type="button" id="sample-list">Try it with a few names</button></p>
<p class="problem" data-field="list-0" hidden></p>
<div id="reading" aria-live="polite"></div>
<div class="field"><label for="list-name">Name of this list</label>
<input id="list-name" maxlength="${LIMITS.listName}" placeholder="Ingredients to avoid" autocomplete="off">
<span class="hint" id="list-hint">Clients see it when your page has more than one list.</span></div>
<p><button class="button quiet small-button" type="button" id="add-list">Add another list</button>
<button class="link-button" type="button" id="remove-list" hidden>Remove this list</button></p>
</section>
<section class="part">
<h2>Your page</h2>
<div class="field"><label for="studio-name">Name of your studio</label>
<input id="studio-name" maxlength="${LIMITS.name}" autocomplete="organization" required>
<span class="problem" data-field="name" hidden></span></div>
<div class="field"><label for="studio-intro">A line for your clients <span class="small">(optional)</span></label>
<textarea id="studio-intro" rows="3" maxlength="${LIMITS.intro}" placeholder="Not sure about a product? Check it before you put it on your skin, and bring me the result."></textarea></div>
<fieldset class="field"><legend>Color</legend><div class="swatches" id="colors"></div></fieldset>
<div class="field"><label for="studio-logo">Logo <span class="small">(optional)</span></label>
<input id="studio-logo" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml">
<button class="link-button" type="button" id="remove-logo" hidden>Remove the logo</button>
<span class="problem" data-field="logo" hidden></span></div>
</section>
<section class="part">
<h2>How clients reach you</h2>
<p class="small">All of this is optional, and shown on your page. With an email address or phone number, clients can send you a product and its result.</p>
<div class="field"><label for="studio-email">Email for clients</label>
<input id="studio-email" type="email" autocomplete="off" maxlength="254">
<span class="problem" data-field="email" hidden></span></div>
<div class="field"><label for="studio-phone">Phone for calls and texts</label>
<input id="studio-phone" type="tel" autocomplete="off" maxlength="30">
<span class="problem" data-field="phone" hidden></span></div>
${[0, 1]
  .map(
    (i) => `<div class="pair"><div class="field"><label for="link-label-${i}">${i ? 'Second button' : 'Button'}</label>
<input id="link-label-${i}" maxlength="${LIMITS.linkLabel}" placeholder="${i ? 'Shop' : 'Book a visit'}" autocomplete="off"></div>
<div class="field"><label for="link-url-${i}">Its web address</label>
<input id="link-url-${i}" type="url" inputmode="url" maxlength="${LIMITS.url}" placeholder="https://" autocomplete="off"></div>
<span class="problem" data-field="link-${i}" hidden></span></div>`,
  )
  .join('')}
</section>
<section class="part" id="finish"></section>
</div>
<aside class="preview" aria-labelledby="preview-title">
<h2 id="preview-title">What clients see</h2>
<iframe src="/studio/preview" title="Preview of your page"></iframe>
</aside>`;

const SAMPLE_ITEMS = [
  'Coconut oil',
  'Octyl palmitate',
  'Isopropyl myristate',
  'Algae',
  'Shea butter',
  'Corn oil',
  'D&C Red No. 30',
];

// `items` are the names in `read`, which lags behind `text` while someone types.
const emptyList = () => ({ name: '', text: '', read: '', items: [], notes: new Map() });

/**
 * Puts the builder into `form`. `config` is a page to change, or null for a new one; `finish` is
 * HTML for the last part of the form. `changed` is called after each change.
 */
export function startBuilder(form, { config, finish, changed = () => {} }) {
  form.innerHTML = FORM;
  $('#finish', form).innerHTML = finish;
  const frame = $('iframe', form);
  const items = $('#list-items', form);
  const field = (id) => $('#' + id, form);

  let lists = [emptyList()];
  let current = 0;
  let accent = ACCENTS[0];
  let logo = '';
  let readings = new Map();
  let framed = false;
  let changing = 0;
  let typing = 0;
  let turn = 0;

  if (config) enter(config);

  function enter(page) {
    field('studio-name').value = page.name;
    field('studio-intro').value = page.intro;
    field('studio-email').value = page.email;
    field('studio-phone').value = page.phone;
    for (const i of [0, 1]) {
      field(`link-label-${i}`).value = page.links[i]?.label ?? '';
      field(`link-url-${i}`).value = page.links[i]?.url ?? '';
    }
    accent = page.accent;
    logo = page.logo;
    lists = page.lists.map((list) => ({
      name: list.name,
      text: list.items.map((item) => item.name).join('\n'),
      read: list.items.map((item) => item.name).join('\n'),
      items: list.items.map((item) => item.name),
      notes: new Map(list.items.filter((i) => i.note).map((i) => [i.name.toLowerCase(), i.note])),
    }));
    if (!lists.length) lists = [emptyList()];
  }

  /** What is in the form now, as the server reads it. */
  function entered() {
    return {
      name: field('studio-name').value,
      intro: field('studio-intro').value,
      accent,
      logo,
      email: field('studio-email').value,
      phone: field('studio-phone').value,
      links: [0, 1].map((i) => ({
        label: field(`link-label-${i}`).value,
        url: field(`link-url-${i}`).value,
      })),
      lists: lists.map((list) => ({
        name: list.name,
        items: list.items.map((name) => ({ name, note: list.notes.get(name.toLowerCase()) ?? '' })),
      })),
    };
  }

  function preview() {
    if (!framed) return;
    const { config: page } = readConfig(entered());
    const shown = {
      ...page,
      name: page.name || 'Your studio',
      lists: page.lists.length ? page.lists : [{ name: '', items: [] }],
    };
    frame.contentWindow.postMessage({ config: shown, label: exampleLabel() }, location.origin);
  }

  /** A label to try the page with. It holds a few names of the list, as labels write them. */
  function exampleLabel() {
    const known = lists[0].items
      .map((name) => readings.get(name))
      .filter((r) => r && (r.kind === 'ingredient' || r.kind === 'words'));
    const other = known.filter((r) => r.names[0].toLowerCase() !== r.name.toLowerCase());
    const names = [...new Set([...other, ...known].map((r) => r.names[0]))].slice(0, 3);
    if (!names.length) return '';
    const label = ['Water', 'Glycerin', names[0], 'Cetearyl Alcohol', names[1], 'Xanthan Gum', names[2], 'Phenoxyethanol'];
    return label.filter(Boolean).join(', ');
  }

  function touched() {
    changed(entered());
    preview();
  }

  function showLists() {
    const list = lists[current];
    const several = lists.length > 1;
    field('lists').hidden = !several;
    fill(
      field('lists'),
      lists.map((each, i) =>
        h(
          'button',
          { type: 'button', class: 'chip', 'aria-pressed': String(i === current), onclick: () => open(i) },
          each.name || `List ${i + 1}`,
        ),
      ),
    );
    items.value = list.text;
    field('list-name').value = list.name;
    field('add-list').hidden = lists.length >= LIMITS.lists;
    field('remove-list').hidden = !several;
    field('sample-list').hidden = lists.some((each) => each.items.length > 0);
    read();
  }

  function open(index) {
    if (lists[current]) readNames(lists[current]).catch(() => {});
    current = index;
    showLists();
  }

  function setItems(names) {
    const list = lists[current];
    list.items = names;
    list.text = names.join('\n');
    list.read = list.text;
    showLists();
    touched();
  }

  /** Brings the names of a list up to date with its text. */
  async function readNames(list) {
    while (list.read !== list.text) {
      const { text } = list;
      const names = await ask('items', { text });
      const seen = new Set();
      list.items = names
        .map((name) => name.slice(0, LIMITS.itemName).trim())
        .filter((name) => !seen.has(name.toLowerCase()) && seen.add(name.toLowerCase()));
      list.read = text;
    }
  }

  /** Reads the names of the list, and shows what each one finds. */
  async function read() {
    const mine = ++turn;
    const list = lists[current];
    try {
      await readNames(list);
      const fresh = list.items;
      const found = await ask('describe', { list: fresh.slice(0, LIMITS.items) });
      if (mine !== turn) return;
      for (const reading of found) readings.set(reading.name, reading);
      field('sample-list').hidden = lists.some((each) => each.items.length > 0);
      showReading(found, fresh.length);
      touched();
    } catch {
      if (mine === turn) fill(field('reading'), h('p', { class: 'problem' }, NO_CHECKER));
    }
  }

  function showReading(found, count) {
    const reading = field('reading');
    if (!found.length) {
      reading.replaceChildren();
      return;
    }
    const unknown = found.filter((r) => r.kind === 'unknown');
    const good = found.length - unknown.length;
    const open = $('details', reading)?.open ?? found.length <= 12;
    fill(
      reading,
      h(
        'p',
        { class: `verdict ${unknown.length ? 'check' : 'clear'}` },
        h('strong', {}, unknown.length ? `We know ${good} of ${plural(found.length, 'name')} from labels.` : found.length === 1 ? 'This is a name we know from labels.' : `We know all ${found.length} names from labels.`),
        unknown.length > 0 &&
          ` We don’t know the other ${unknown.length === 1 ? 'one' : unknown.length} from labels, so ${unknown.length === 1 ? 'it’s' : 'they’re'} only found where a label prints the same words, and clients are told so.`,
        count > found.length && ` A list can hold ${LIMITS.items} names; this one has ${count}.`,
      ),
      unknown.length > 0 &&
        h(
          'ul',
          { class: 'unread-list' },
          unknown.map((r) =>
            h(
              'li',
              {},
              h('span', {}, r.name),
              r.suggestion &&
                h(
                  'button',
                  { type: 'button', class: 'link-button', onclick: () => replace(r.name, r.suggestion) },
                  `Change to “${r.suggestion}”`,
                ),
              h(
                'button',
                { type: 'button', class: 'link-button', 'aria-label': `Remove ${r.name}`, onclick: () => replace(r.name) },
                'Remove',
              ),
            ),
          ),
        ),
      h(
        'details',
        { class: 'tip', open },
        h('summary', {}, 'See what each name finds, and add notes for clients'),
        h('ul', { class: 'readings' }, found.map(row)),
      ),
    );
  }

  function row(reading) {
    const { name } = reading;
    const { notes } = lists[current];
    const id = name.toLowerCase();
    const note = h('input', {
      'aria-label': `Note about ${name}`,
      maxlength: LIMITS.note,
      placeholder: 'Try squalane instead.',
      value: notes.get(id) ?? '',
      hidden: !notes.get(id),
      oninput({ target }) {
        if (target.value.trim()) notes.set(id, target.value);
        else notes.delete(id);
        later();
      },
    });
    const add = h(
      'button',
      {
        type: 'button',
        class: 'link-button',
        'aria-label': `Add a note about ${name}`,
        hidden: Boolean(notes.get(id)),
        onclick() {
          add.hidden = true;
          note.hidden = false;
          note.focus();
        },
      },
      'Add a note',
    );
    return h('li', {}, h('div', {}, h('b', {}, name), h('span', {}, finds(reading))), add, note);
  }

  function replace(name, other) {
    const names = lists[current].items.flatMap((each) =>
      each !== name ? [each] : other ? [other] : [],
    );
    setItems(names);
  }

  function later() {
    clearTimeout(changing);
    changing = setTimeout(touched, WAIT);
  }

  function showColors() {
    const own = !ACCENTS.includes(accent);
    fill(
      field('colors'),
      ACCENTS.map((color, i) => {
        const swatch = h('input', {
          type: 'radio',
          name: 'color',
          value: color,
          checked: color === accent,
          'aria-label': COLOR_NAMES[i],
          onchange: () => pick(color),
        });
        swatch.style.setProperty('--swatch', color);
        return swatch;
      }),
      h(
        'label',
        { class: 'own-color' },
        h('input', { type: 'color', value: accent, oninput: ({ target }) => pick(target.value) }),
        own ? 'Your color' : 'Another color',
      ),
    );
  }

  function pick(color) {
    accent = color;
    for (const swatch of form.querySelectorAll('[name=color]')) swatch.checked = swatch.value === color;
    later();
  }

  async function setLogo(file) {
    complain([]);
    try {
      logo = file ? await shrink(file) : '';
    } catch {
      complain([{ field: 'logo', message: 'This picture could not be read. Use a PNG, JPEG or WebP image.' }]);
    }
    field('remove-logo').hidden = !logo;
    if (!logo) field('studio-logo').value = '';
    touched();
  }

  /** Shows what to correct, beside the fields, and goes to the first one. */
  function complain(problems) {
    for (const place of form.querySelectorAll('.problem[data-field]')) {
      const messages = problems
        .filter((p) => p.field === place.dataset.field || (place.dataset.field === 'list-0' && /^list-/.test(p.field)))
        .map((p) => p.message);
      place.textContent = messages.join(' ');
      place.hidden = !messages.length;
    }
    const first = $('.problem[data-field]:not([hidden])', form);
    if (!first) return;
    const part = first.closest('.pair, .field') ?? first.closest('.part');
    ($('input:not([type=radio]), textarea', part) ?? part).focus();
  }

  items.addEventListener('input', () => {
    lists[current].text = items.value;
    clearTimeout(typing);
    typing = setTimeout(read, WAIT);
  });
  field('list-name').addEventListener('input', ({ target }) => {
    lists[current].name = target.value;
    const tab = field('lists').children[current];
    if (tab) tab.textContent = target.value || `List ${current + 1}`;
    later();
  });
  for (const id of ['studio-name', 'studio-intro', 'studio-email', 'studio-phone', 'link-label-0', 'link-url-0', 'link-label-1', 'link-url-1'])
    field(id).addEventListener('input', later);
  field('sample-list').addEventListener('click', () => {
    lists[current].text = SAMPLE_ITEMS.join('\n');
    showLists();
  });
  field('add-list').addEventListener('click', () => {
    lists.push(emptyList());
    open(lists.length - 1);
    items.focus();
    touched();
  });
  field('remove-list').addEventListener('click', () => {
    if (lists[current].items.length && !confirm(`Remove “${lists[current].name || `List ${current + 1}`}”?`)) return;
    lists.splice(current, 1);
    open(Math.max(0, current - 1));
    touched();
  });
  field('studio-logo').addEventListener('change', ({ target }) => target.files[0] && setLogo(target.files[0]));
  field('remove-logo').addEventListener('click', () => setLogo(null));
  addEventListener('message', ({ origin, data, source }) => {
    if (origin !== location.origin || source !== frame.contentWindow || data !== 'preview ready') return;
    framed = true;
    preview();
  });

  field('remove-logo').hidden = !logo;
  showColors();
  showLists();
  /** Reads the names just typed in any list, so that `entered` has them, or fails. */
  const settle = async () => {
    clearTimeout(typing);
    try {
      await Promise.all(lists.map(readNames));
    } catch {
      throw new Error(NO_CHECKER);
    }
    await read();
  };
  return { entered, complain, settle };
}

const COLOR_NAMES = ['Deep green', 'Forest', 'Clay', 'Berry', 'Violet', 'Blue', 'Olive', 'Charcoal'];

/** What a name on a list finds, in words. */
function finds(reading) {
  const text = covers(reading);
  return reading.broad
    ? `${text} Names alone can’t rule this out, so clients are told that. Name the ingredients you mean if you can.`
    : text;
}

function covers({ name, kind, names, count, group, missing }) {
  switch (kind) {
    case 'group':
      return GROUP_FINDS[group];
    case 'both':
      return 'Counts when one label has all of them.';
    case 'either':
      return `Finds any of these: ${names.join(', ')}.${missing?.length ? ` We don’t know ${listed(missing)} from labels.` : ''}`;
    case 'unknown':
      return 'Not a name we know from labels. Only found where a label prints the same words.';
    default:
      if (count === 1)
        return names[0].toLowerCase() === name.toLowerCase()
          ? 'Labels use this name.'
          : `On labels as ${listed(names)}.`;
      return count === names.length
        ? `On labels as ${listed(names)}.`
        : `Finds ${count} names, such as ${listed(names.slice(0, 2))}.`;
  }
}

const GROUP_FINDS = {
  parabens: 'Finds every paraben.',
  sulfates: 'Finds every cleansing sulfate.',
  silicones: 'Finds every silicone.',
  'iron-oxides': 'Finds every iron oxide.',
  'formaldehyde-releasers': 'Finds formaldehyde and the preservatives that release it.',
  isothiazolinones: 'Finds every isothiazolinone.',
  'fragrance-allergens': 'Finds fragrance and the fragrance allergens that labels in the EU must name.',
  'essential-oils': 'Finds the common essential oils.',
  retinoids: 'Finds retinol and every other form of vitamin A.',
  ahas: 'Finds glycolic, lactic, mandelic, malic and tartaric acid and their salts.',
  salicylates: 'Finds salicylic acid, its salts and esters, and willow bark.',
  pfas: 'Finds fluorinated ingredients.',
  'drying-alcohols': 'Finds denatured, ethyl and isopropyl alcohol.',
  'synthetic-dyes': 'Finds dyes such as Red 40 and Yellow 5. Mineral and plant colors don’t count.',
  'fatty-alcohols': 'Finds cetyl, cetearyl, stearyl and the other fatty alcohols.',
  'fatty-acids': 'Finds lauric, myristic, stearic and the other fatty acids.',
  'chemical-sunscreens': 'Finds avobenzone, octinoxate and the other chemical filters.',
  pegs: 'Finds PEGs and other ethoxylated ingredients, such as polysorbates and ceteareths.',
};

/** Makes a picture small enough for the page. */
async function shrink(file) {
  const address = URL.createObjectURL(file);
  try {
    const picture = new Image();
    picture.src = address;
    await picture.decode();
    // Drawings can come without a size.
    const width = picture.naturalWidth || 480;
    const height = picture.naturalHeight || 200;
    for (let scale = Math.min(1, 480 / width, 240 / height); scale * width >= 24; scale *= 0.75) {
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      canvas.getContext('2d').drawImage(picture, 0, 0, canvas.width, canvas.height);
      const data = canvas.toDataURL('image/webp', 0.9);
      if (data.length <= LIMITS.logo) return data;
    }
    throw new Error('The picture is too large.');
  } finally {
    URL.revokeObjectURL(address);
  }
}
