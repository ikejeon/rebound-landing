/** A studio's own view of its page: how to share it, how it is used, paying, and changing it. */
import { $, copy, fill, h, listed, memory, plural } from './dom.js';
import { PLAN, SUPPORT } from './plan.js';
import { startBuilder } from './studio-builder.js';
import { renderSVG } from './vendor/uqr.js';

const PAGES = 'rebound-studios';
// The page that someone went to Stripe for, and the payments that Stripe has not reported yet.
const PAYING = 'rebound-studio-paying';
const PAID = 'rebound-studio-paid';
const DAY = 24 * 60 * 60 * 1000;
const main = $('#main');
const params = new URLSearchParams(location.search);
const day = (time) =>
  new Date(time).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

let slug = '';
let key = '';
// In case that the browser refuses to remember.
let paid = null;

class Refused extends Error {
  constructor({ message, problems }, status) {
    super(message);
    this.problems = problems;
    this.status = status;
  }
}

async function request(method, body) {
  const response = await fetch(`/api/studio/${slug}`, {
    method,
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  const answer = await response.json();
  if (!response.ok) throw new Refused(answer, response.status);
  return answer;
}

function notice(title, ...content) {
  fill(main, h('div', { class: 'article' }, h('h1', {}, title), content));
}

/** The page from the link, the one that was just paid for, or the last one that this browser has edited. */
function chosen() {
  const [, fromSlug, fromKey] = /^#([a-z\d-]+)\.([\w-]+)$/i.exec(location.hash) ?? [];
  if (fromSlug) return { slug: fromSlug, key: fromKey };
  const pages = memory.get(PAGES) ?? [];
  const paying = params.has('paid') && memory.get(PAYING);
  return pages.find((page) => page.slug === paying?.slug) ?? pages[0] ?? null;
}

function keep(name) {
  const others = (memory.get(PAGES) ?? []).filter((page) => page.slug !== slug);
  memory.set(PAGES, [{ slug, key, name }, ...others]);
}

/** Only with this key: a link that was copied wrong must not take the place of a good one. */
function forget() {
  const others = (memory.get(PAGES) ?? []).filter((page) => page.slug !== slug || page.key !== key);
  memory.set(PAGES, others);
}

/**
 * Whether Stripe sent this browser back from a payment that it has not reported yet. Kept for
 * longer than a visit, so that nobody is asked to pay twice. `reported` is how many subscriptions
 * Stripe has reported: once there is one more, the server knows better, also when it failed.
 */
function hasPaid({ reported }) {
  const note = paid ?? memory.get(PAID)?.[slug];
  return Boolean(note) && Date.now() - note.at < 7 * DAY && reported <= note.reported;
}

function notePayment(note) {
  paid = note;
  memory.set(PAID, { ...memory.get(PAID), [slug]: note });
}

async function open() {
  const page = chosen();
  if (!page) {
    notice(
      'Open your edit link',
      h('p', {}, 'You got it when you made your page. It starts with this address and ends with a long code.'),
      h('p', {}, 'Lost it? Write to ', h('a', { href: `mailto:${SUPPORT}` }, SUPPORT), ' from the email address of your page, and we’ll send a new one.'),
      h('p', {}, h('a', { class: 'button', href: '/studio/' }, 'Make a page')),
    );
    return;
  }
  ({ slug, key } = page);
  try {
    show(await request('GET'));
  } catch (error) {
    if (error.status === 404) forget();
    notice(
      error.status === 404 ? 'This edit link doesn’t work' : 'Your page couldn’t be loaded',
      h('p', {}, error.status ? error.message : 'Check your connection and reload.'),
      h('p', {}, 'Need help? Write to ', h('a', { href: `mailto:${SUPPORT}` }, SUPPORT), '.'),
    );
  }
}

function show(studio) {
  const { config } = studio;
  keep(config.name);
  document.title = `${config.name} | Rebound Studio`;
  const link = `${location.origin}/s/${slug}`;
  const edit = `${location.origin}/studio/edit/#${slug}.${key}`;
  const plan = h('section', { id: 'plan', 'aria-live': 'polite' });
  fill(
    main,
    h(
      'div',
      { class: 'wide section-top stack' },
      h('h1', {}, config.name),
      params.has('new') &&
        h(
          'div',
          { class: 'verdict clear' },
          h('h2', {}, 'Your page is live'),
          h('p', {}, 'Keep this edit link. It’s the only way to change the page.'),
          editLink(edit, studio.email),
        ),
      plan,
    ),
    h('div', { class: 'wide section split' }, sharing(link, config), usage(studio.counts)),
    h('div', { class: 'wide section' }, h('form', { id: 'builder', class: 'builder' })),
    h(
      'div',
      { class: 'wide section split' },
      h('section', { class: 'stack' }, h('h2', {}, 'Your edit link'), h('p', {}, 'Anyone with this link can change your page, so share it only with people you trust.'), editLink(edit, studio.email)),
      h('section', { class: 'stack' }, h('h2', {}, 'Delete this page'), h('p', {}, 'This removes the page, its lists and its counts for good.'), removal(studio)),
    ),
  );
  showPlan(plan, studio);
  editor(studio);
  if (params.has('paid')) waitForPayment(plan, studio);
}

function editLink(edit, email) {
  const body = encodeURIComponent(`The link to change my page:\n${edit}`);
  return h(
    'div',
    { class: 'actions' },
    h('button', { type: 'button', class: 'button quiet', onclick: ({ target }) => copy(edit, target) }, 'Copy the edit link'),
    h('a', { class: 'button quiet', href: `mailto:${email}?subject=${encodeURIComponent('My Rebound edit link')}&body=${body}` }, 'Email it to me'),
  );
}

function showPlan(plan, studio) {
  const { state, waiting, reported, pastDue, ends, trialEnds, pay } = studio;
  const toStripe = () => memory.set(PAYING, { slug, reported });
  const left = Math.max(1, Math.ceil((trialEnds - Date.now()) / DAY));
  const subscribe = pay.monthly
    ? h(
        'div',
        { class: 'actions' },
        h('a', { class: 'button', href: pay.monthly, onclick: toStripe, onauxclick: toStripe }, `Subscribe for $${PLAN.monthly} a month`),
        pay.yearly && h('a', { class: 'button quiet', href: pay.yearly, onclick: toStripe, onauxclick: toStripe }, `$${PLAN.yearly} a year`),
        h('p', { class: 'small' }, 'Renews each month or year until you cancel. Paying by the year saves two months.'),
      )
    : h('p', {}, 'To subscribe, write to ', h('a', { href: `mailto:${SUPPORT}` }, SUPPORT), '.');
  const manage = pay.portal
    ? h('p', {}, h('a', { href: pay.portal }, 'Change your card, see invoices or cancel'), h('br'), h('span', { class: 'small' }, `Stripe sends a login link to the email address that you paid with. If that doesn’t work, write to ${SUPPORT}.`))
    : h('p', {}, 'To change or cancel your subscription, write to ', h('a', { href: `mailto:${SUPPORT}` }, SUPPORT), '.');
  const box = (kind, title, ...rest) =>
    h('div', { class: `verdict ${kind}` }, h('h2', {}, title), rest);
  const notPaid = () => {
    notePayment(null);
    showPlan(plan, studio);
  };
  // Neither of these may offer to subscribe again.
  const pending = waiting
    ? [
        box('check', 'Your subscription is waiting for a payment', h('p', {}, 'Bank payments can take a few days. If your card was refused, change it here.')),
        manage,
      ]
    : state !== 'paid' &&
      hasPaid(studio) && [
        box('check', 'Your payment isn’t confirmed yet', h('p', {}, `You don’t need to pay again. Reload in a few minutes. If it stays like this, write to ${SUPPORT}.`)),
        h('p', {}, h('button', { type: 'button', class: 'link-button', onclick: notPaid }, 'I haven’t paid for this page')),
      ];
  const works = state === 'paused' ? 'Until then, the page is switched off.' : `The page works until ${day(trialEnds)} in any case.`;
  const views = {
    trial: () => [
      box('', `Free until ${day(trialEnds)}`, h('p', {}, `${plural(left, 'day')} left. Without a subscription the page switches off then, and we keep it for ${PLAN.keptDays} days.`)),
      subscribe,
    ],
    paused: () => [
      box('avoid', 'Your page is switched off', h('p', {}, `Subscribe to switch it on again, unchanged. We delete it ${PLAN.keptDays} days after it was switched off.`)),
      subscribe,
    ],
    paid: () => [
      pastDue
        ? box('check', 'Your last payment failed', h('p', {}, 'The page still works. Update your card to keep it on.'))
        : box('clear', ends ? `Cancelled. Your page works until ${day(ends)}` : 'Your subscription is active'),
      manage,
    ],
  };
  fill(plan, pending ? [...pending, h('p', {}, works)] : views[state]());
  plan.className = 'stack';
}

/** Stripe reports a payment a moment after it sends the customer back. */
async function waitForPayment(plan, studio) {
  const paying = memory.get(PAYING);
  const before = paying?.slug === slug ? paying.reported : studio.reported;
  if (studio.state !== 'paid') notePayment({ at: Date.now(), reported: before });
  history.replaceState(null, '', `${location.pathname}#${slug}.${key}`);
  for (let i = 0; hasPaid(studio) && studio.state !== 'paid' && i < 20; i++) {
    if (!i) fill(plan, h('p', { class: 'verdict' }, 'Thank you. Waiting for the payment to be confirmed…'));
    await new Promise((resolve) => setTimeout(resolve, 2000));
    studio = await request('GET').catch(() => studio);
  }
  showPlan(plan, studio);
}

function sharing(link, config) {
  const svg = renderSVG(link, { border: 2, ecc: 'M' });
  const picture = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  const embed = `<iframe src="${link}" title="Check a product" allow="clipboard-write" style="width:100%;height:900px;border:0"></iframe>`;
  return h(
    'section',
    { class: 'stack' },
    h('h2', {}, 'Share it'),
    h('p', {}, h('a', { href: link, target: '_blank', class: 'page-link' }, link.replace(/^https?:\/\//, ''))),
    h(
      'div',
      { class: 'actions' },
      h('button', { type: 'button', class: 'button', onclick: ({ target }) => copy(link, target) }, 'Copy the link'),
      h('button', { type: 'button', class: 'button quiet', onclick: () => print() }, 'Print a card'),
      h('a', { class: 'button quiet', href: picture, download: `${slug}-qr.svg` }, 'QR code'),
    ),
    h('p', { class: 'small' }, 'Good places: your booking confirmation, your Instagram profile, and a card at the front desk.'),
    h(
      'details',
      { class: 'tip' },
      h('summary', {}, 'Show it inside your website'),
      h('p', {}, 'Paste this where your website builder accepts HTML. Some booking sites don’t allow it; use the link there.'),
      h('textarea', { rows: 3, readonly: true, 'aria-label': 'HTML for your website', onfocus: ({ target }) => target.select() }, embed),
    ),
    h(
      'div',
      { class: 'print-card', 'aria-hidden': 'true' },
      h('p', { class: 'print-name' }, config.name),
      h('img', { src: picture, alt: '' }),
      h('p', { class: 'print-ask' }, 'Can I use this product?'),
      h('p', {}, 'Scan, paste the ingredients, and see what to avoid.'),
      h('p', { class: 'small' }, link.replace(/^https?:\/\//, '')),
    ),
  );
}

function usage(counts) {
  const month = (text) =>
    new Date(`${text}-15T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const items = Object.entries(counts[0]?.items ?? {}).sort((a, b) => b[1] - a[1]);
  return h(
    'section',
    { class: 'stack' },
    h('h2', {}, 'How it’s used'),
    !counts.length && h('p', {}, 'No labels have been checked yet. Send the link to a few clients to start.'),
    counts.length > 0 &&
      h(
        'table',
        { class: 'pairs' },
        h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Month'), h('th', { scope: 'col' }, 'Labels checked'), h('th', { scope: 'col' }, 'With something on your list'))),
        h(
          'tbody',
          {},
          counts.map(({ month: name, checks, verdicts }) =>
            h('tr', {}, h('th', { scope: 'row' }, month(name)), h('td', {}, String(checks)), h('td', {}, String(verdicts.avoid ?? 0))),
          ),
        ),
      ),
    items.length > 0 &&
      h('p', {}, `Found most this month: ${listed(items.slice(0, 5).map(([name]) => name), 5)}.`),
    h('p', { class: 'small' }, 'We count labels and matches, never who checked them or what the product was.'),
  );
}

function editor(studio) {
  const form = $('#builder');
  let saved = '';
  let { updated } = studio;
  const said = (text, bad) => {
    const place = $('#save-note', form);
    place.textContent = text;
    place.classList.toggle('problem', bad);
  };
  const builder = startBuilder(form, {
    config: studio.config,
    finish: `
<h2>Save</h2>
<div class="field"><label for="owner-email">Your email</label>
<input id="owner-email" type="email" autocomplete="email" maxlength="254" required>
<span class="hint">For news about your page. Clients don’t see it.</span>
<span class="problem" data-field="owner" hidden></span></div>
<p><button class="button" type="submit">Save changes</button></p>
<p id="save-note" role="status"></p>`,
  });
  const email = $('#owner-email', form);
  email.value = studio.email;
  const state = () => JSON.stringify([builder.entered(), email.value]);
  // The builder reads the lists first.
  setTimeout(() => (saved ||= state()), 1500);
  form.noValidate = true;
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = $('button[type=submit]', form);
    button.disabled = true;
    said('', false);
    builder.complain([]);
    try {
      await builder.settle();
      const sent = { config: builder.entered(), email: email.value.trim(), updated };
      const next = await request('PUT', sent);
      ({ updated } = next);
      saved = state();
      keep(next.config.name);
      $('h1', main).textContent = next.config.name;
      said('Saved. Your page shows the changes now.', false);
    } catch (error) {
      builder.complain(error.problems ?? []);
      const isOffline = error instanceof TypeError || error instanceof SyntaxError;
      said(isOffline ? 'Not saved. Check your connection and try again.' : `Not saved. ${error.message}`, true);
    } finally {
      button.disabled = false;
    }
  });
  addEventListener('beforeunload', (event) => {
    if (saved && state() !== saved) event.preventDefault();
  });
}

function removal({ config }) {
  const note = h('p', { class: 'problem', role: 'alert', hidden: true });
  return [
    h(
      'p',
      {},
      h(
        'button',
        {
          type: 'button',
          class: 'button quiet',
          async onclick() {
            if (!confirm(`Delete the page of ${config.name}? This can’t be undone.`)) return;
            try {
              await request('DELETE');
              forget();
              history.replaceState(null, '', location.pathname);
              notice('Your page is deleted', h('p', {}, h('a', { href: '/studio/' }, 'Make a new one')));
            } catch (error) {
              note.textContent = error.status ? error.message : 'Not deleted. Check your connection and try again.';
              note.hidden = false;
            }
          },
        },
        'Delete the page',
      ),
    ),
    note,
  ];
}

addEventListener('hashchange', () => location.reload());
open();
