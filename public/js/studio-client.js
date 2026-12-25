/** Brings a studio's page to life: its clients compare a label with the studio's list. */
import { ask, NO_CHECKER } from './ask.js';
import { $, copy, h } from './dom.js';
import { headline, reason, showResult } from './result-view.js';

const MOST_PRODUCTS = 20;

/** Starts the page in this document. `counts` tells whether checks are counted for the studio. */
export function startStudio({ slug, name, email, phone, lists }, counts) {
  const form = $('#check');
  const label = $('#label');
  const result = $('#result');
  const problem = $('.problem', form);
  let counted = '';
  let products = counts ? remembered(slug) : [];
  let current = null;

  const chosen = () => lists[Number(form.elements.list?.value ?? 0)];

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
    const button = $('button[type=submit]', form);
    button.disabled = true;
    const { name: title, items } = chosen();
    try {
      const summary = await ask('check', { label: label.value, list: items.map((i) => i.name) });
      if (!summary.label.length) {
        result.hidden = true;
        complain('There are no ingredient names in this text.');
        return;
      }
      const kind = showResult(result, summary, {
        listSize: items.length,
        notes: new Map(items.filter((i) => i.note).map((i) => [i.name, i.note])),
        onCorrect: correct,
        actions: [again()],
        move,
      });
      keep(summary, title);
      count(summary, kind, title);
    } catch {
      complain(NO_CHECKER);
    } finally {
      button.disabled = false;
    }
  }

  /** Counts a label once, and only what the studio may know: see checks.mjs. */
  function count(summary, verdict, title) {
    const about = title + '\n' + label.value.trim();
    if (!counts || about === counted) return;
    counted = about;
    const found = summary.found.flatMap((entry) => entry.reasons.map((r) => r.avoided));
    fetch(`/api/checks/${slug}`, {
      method: 'POST',
      body: JSON.stringify({ verdict, found }),
      keepalive: true,
    }).catch(() => {});
  }

  /** Keeps the answer with those before it, so that a client can send a whole routine at once. */
  function keep(summary, title) {
    const text = label.value.trim();
    const product = {
      text,
      title,
      answer: headline(summary, false),
      found: summary.found.map((entry) => `${entry.text}: ${reason(entry.reasons[0], false)}`),
      unread: summary.unread.map((entry) => entry.text),
    };
    const at = products.findIndex((p) => p.title === title && (p.text === text || p === current));
    if (at < 0) products.push({ ...product, name: '' });
    else products[at] = { ...product, name: products[at].name };
    current = products[at < 0 ? products.length - 1 : at];
    products = products.slice(-MOST_PRODUCTS);
    showProducts();
  }

  function showProducts() {
    if (counts) remember(slug, products);
    const section = $('#products');
    section.hidden = !products.length;
    if (!products.length) return;
    const rows = products.map((product, i) =>
      h(
        'li',
        {},
        h('input', {
          'aria-label': `Name of product ${i + 1}`,
          placeholder: `Name of product ${i + 1}`,
          maxlength: 80,
          value: product.name,
          oninput({ target }) {
            product.name = target.value;
            if (counts) remember(slug, products);
            refresh();
          },
        }),
        h('span', {}, product.answer),
        h(
          'button',
          {
            type: 'button',
            class: 'link-button',
            'aria-label': `Remove product ${i + 1}`,
            onclick() {
              products.splice(i, 1);
              showProducts();
            },
          },
          'Remove',
        ),
      ),
    );
    const actions = h('div', { class: 'actions' });
    const refresh = () => actions.replaceChildren(...sending());
    refresh();
    section.replaceChildren(
      h('h2', { id: 'products-title' }, 'Products you checked'),
      h(
        'p',
        { class: 'small' },
        `Check your whole routine, then share it${email || phone ? ` with ${name}` : ''}. Nothing is sent until you send it.`,
      ),
      h('ol', { class: 'product-list' }, rows),
      actions,
    );
  }

  /** Opens a message with all answers in it, or copies them. */
  function sending() {
    // Long addresses fail in some mail apps.
    const short = encodeURIComponent(report(products, name, lists.length > 1, 1700));
    return [
      email &&
        h(
          'a',
          { class: 'button', href: `mailto:${email}?subject=${encodeURIComponent('Can I use these products?')}&body=${short}` },
          `Email ${name}`,
        ),
      phone &&
        h('a', { class: `button${email ? ' quiet' : ''}`, href: `sms:${phone.replace(/[^\d+]/g, '')}?&body=${short}` }, 'Text'),
      h(
        'button',
        {
          type: 'button',
          class: 'button quiet',
          onclick: ({ target }) => copy(report(products, name, lists.length > 1), target),
        },
        'Copy',
      ),
    ].filter(Boolean);
  }

  function again() {
    return h(
      'button',
      {
        type: 'button',
        class: 'button quiet',
        onclick() {
          label.value = '';
          current = null;
          result.hidden = true;
          label.focus();
        },
      },
      'Check another product',
    );
  }

  function correct(text, suggestion) {
    label.value = label.value.replace(text, suggestion);
    check(false);
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    check();
  });
  for (const choice of form.querySelectorAll('[name=list]'))
    choice.addEventListener('change', () => {
      if (!result.hidden && label.value.trim()) check(false);
    });
  showProducts();
  ask('ready').catch(() => {});
}

/** The answers as text, without the ingredient lists when they would make it longer than `most`. */
function report(products, studio, several, most = Infinity) {
  const write = (whole) =>
    [
      `I checked ${products.length === 1 ? 'a product' : `${products.length} products`} with the list of ${studio}.`,
      ...products.flatMap((product, i) => [
        '',
        `${i + 1}. ${product.name.trim() || 'Product'}${several ? ` (${product.title})` : ''}`,
        `${product.answer}.`,
        ...product.found.map((line) => `- ${line}`),
        ...(product.unread.length ? [`Not recognized: ${product.unread.join(', ')}`] : []),
        ...(whole ? [`Ingredients: ${product.text.replace(/\s+/g, ' ')}`] : []),
      ]),
    ].join('\n');
  const text = write(true);
  if (text.length <= most) return text;
  const shorter = write(false);
  return shorter.length > most ? shorter.slice(0, most) + ' …' : shorter;
}

/** Answers last until the tab is closed. */
function remember(slug, products) {
  try {
    sessionStorage.setItem(`rebound-products-${slug}`, JSON.stringify(products));
  } catch {
    // Private windows can refuse.
  }
}

function remembered(slug) {
  try {
    return JSON.parse(sessionStorage.getItem(`rebound-products-${slug}`)) ?? [];
  } catch {
    return [];
  }
}

const data = document.getElementById('studio');
if (data) {
  const studio = JSON.parse(data.textContent);
  startStudio(studio, studio.slug !== 'sample');
}
