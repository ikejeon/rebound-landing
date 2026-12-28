import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, beforeEach, test } from 'node:test';
import { openStudios } from '../netlify/lib/stores.mjs';
import { subscriptionNews } from '../netlify/lib/stripe.mjs';
import { NEW_PAGES_A_DAY, NEW_PAGES_EACH, Studios, network, slugFor } from '../netlify/lib/studios.mjs';
import { PLAN } from '../public/js/plan.js';
import { loadFunctions, openStore } from '../scripts/dev.mjs';

const DAY = 24 * 60 * 60 * 1000;
const SECRET = 'whsec_test';
const CONFIG = {
  name: 'Fern & Clay',
  accent: '#7a3e2b',
  email: 'hello@example.com',
  lists: [{ name: 'Breakout-prone', items: [{ name: 'Coconut oil', note: 'Try squalane.' }, { name: 'Algae' }, { name: 'constructor' }] }],
};
const PAGE = { config: CONFIG, email: 'owner@example.com' };

let directory, store, functions, studios, time;

before(async () => {
  directory = await mkdtemp(join(tmpdir(), 'studios-'));
  store = await openStore(directory);
  functions = await loadFunctions();
  process.env.STRIPE_WEBHOOK_SECRET = SECRET;
  process.env.STUDIO_MONTHLY_LINK = 'https://buy.stripe.com/test_month';
  delete process.env.STUDIO_YEARLY_LINK;
  delete process.env.STUDIO_PORTAL_LINK;
});

after(async () => {
  await store.stop();
  await rm(directory, { recursive: true });
});

beforeEach(async () => {
  const { stores } = openStudios();
  for (const each of Object.values(stores)) await each.deleteAll();
  time = Date.UTC(2027, 0, 10, 12);
  studios = new Studios(stores, () => time);
});

function call(method, path, body, key) {
  return functions(
    new Request('https://rebound.test' + path, {
      method,
      headers: key ? { Authorization: `Bearer ${key}` } : {},
      body: body && JSON.stringify(body),
    }),
  );
}

async function make(page = PAGE) {
  const response = await call('POST', '/api/studio', page);
  assert.equal(response.status, 201);
  return response.json();
}

/** Sends an event as Stripe does. */
function stripe(type, object, { at = Date.now(), secret = SECRET, change = (body) => body } = {}) {
  const body = JSON.stringify({ type, created: Math.floor(at / 1000), data: { object } });
  const now = Math.floor(Date.now() / 1000);
  const signature = createHmac('sha256', secret).update(`${now}.${body}`).digest('hex');
  return functions(
    new Request('https://rebound.test/api/stripe', {
      method: 'POST',
      headers: { 'Stripe-Signature': `t=${now},v1=${'0'.repeat(64)},v1=${signature}` },
      body: change(body),
    }),
  );
}

const bought = (slug, id = 'sub_1') => ({
  mode: 'subscription',
  subscription: id,
  customer: 'cus_1',
  client_reference_id: slug,
  payment_status: 'paid',
});

test('a page is made, read and changed with its key, and with nothing else', async () => {
  const made = await make();
  assert.equal(made.slug, 'fern-and-clay');
  assert.equal(made.state, 'trial');
  assert.match(made.key, /^[\w-]{22}$/);
  assert.equal(
    made.pay.monthly,
    'https://buy.stripe.com/test_month?client_reference_id=fern-and-clay&prefilled_email=owner%40example.com',
  );
  assert.equal(made.pay.yearly, null);

  for (const key of [undefined, 'wrong', made.key + 'x'])
    for (const method of ['GET', 'PUT', 'DELETE'])
      assert.equal((await call(method, '/api/studio/fern-and-clay', method === 'PUT' ? PAGE : undefined, key)).status, 404);

  const changed = await call(
    'PUT',
    '/api/studio/fern-and-clay',
    { ...PAGE, config: { ...CONFIG, name: 'Clay & Fern' } },
    made.key,
  );
  assert.equal((await changed.json()).config.name, 'Clay & Fern');
  const read = await (await call('GET', '/api/studio/fern-and-clay', undefined, made.key)).json();
  assert.equal(read.slug, 'fern-and-clay');
  assert.equal(read.config.name, 'Clay & Fern');
  assert.equal(JSON.stringify(read).includes('keyHash'), false);
});

test('two studios of the same name get different addresses', async () => {
  const [a, b] = [await make(), await make()];
  assert.equal(a.slug, 'fern-and-clay');
  assert.match(b.slug, /^fern-and-clay-[0-9a-f]{4}$/);
  assert.match((await make({ ...PAGE, config: { ...CONFIG, name: 'Sample' } })).slug, /^sample-/);
  assert.match((await make({ ...PAGE, config: { ...CONFIG, name: '피부 연구소' } })).slug, /^studio/);
  assert.equal(slugFor("Zoë's Skin—Studio!"), 'zoes-skin-studio');
});

test('mistakes are explained, field by field', async () => {
  const response = await call('POST', '/api/studio', {
    email: 'nobody',
    config: { name: '', email: 'x', phone: 'call me', links: [{ url: 'javascript:alert(1)' }], lists: [], logo: 'data:image/svg+xml;base64,AAAA' },
  });
  assert.equal(response.status, 422);
  const { problems } = await response.json();
  assert.deepEqual(problems.map((p) => p.field).sort(), ['email', 'link-0', 'list-0', 'logo', 'name', 'owner', 'phone']);
  assert.equal((await call('POST', '/api/studio', undefined)).status, 400);
});

test('clients see the page during the trial, and a notice after it', async () => {
  const { slug } = await studios.create(PAGE);
  const page = async () => {
    const studio = await studios.find(slug);
    return (await studios.status(studio)).state;
  };
  assert.equal(await page(), 'trial');
  time += PLAN.trialDays * DAY + 1;
  assert.equal(await page(), 'paused');

  // The functions go by the real time.
  await studios.extend(slug, -400);
  const paused = await call('GET', `/s/${slug}`);
  assert.equal(paused.status, 404);
  assert.match(await paused.text(), /Fern &amp; Clay’s checker is paused/);
  assert.equal((await call('GET', '/s/nobody')).status, 404);
});

test('what a studio enters cannot break out of its page', async () => {
  const attack = '</script><script>alert(1)</script>"\'><img src=x onerror=alert(1)>';
  const { slug } = await make({
    email: 'owner@example.com',
    config: {
      name: attack,
      intro: attack,
      accent: '#fff;}body{display:none}',
      links: [{ label: attack, url: 'https://example.com/"onmouseover="alert(1)' }],
      lists: [{ name: attack, items: [{ name: attack, note: attack }] }, { name: 'b', items: [{ name: 'c' }] }],
    },
  });
  const response = await call('GET', `/s/${slug}`);
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.equal(html.match(/<script/g).length, 2);
  assert.equal(html.includes('<img src=x'), false);
  assert.equal(html.includes('"onmouseover="'), false);
  assert.match(html, /--accent:#0b5d4c;/);
  assert.match(response.headers.get('content-security-policy'), /script-src 'self';/);
  const data = JSON.parse(/<script type="application\/json" id="studio">(.*?)<\/script>/s.exec(html)[1]);
  assert.equal(data.lists[0].items[0].name, attack.slice(0, 100).trim());
  assert.equal(html.includes('owner@example.com'), false);
});

test('a purchase turns the page on, and its end turns it off', async () => {
  const { slug, key } = await make();
  await studios.extend(slug, -400);
  const state = async () => (await (await call('GET', `/api/studio/${slug}`, undefined, key)).json()).state;
  assert.equal(await state(), 'paused');

  const start = Date.now();
  assert.equal((await stripe('checkout.session.completed', bought(slug), { at: start })).status, 200);
  assert.equal(await state(), 'paid');
  assert.equal((await call('GET', `/s/${slug}`)).headers.get('x-robots-tag'), null);
  assert.equal((await call('DELETE', `/api/studio/${slug}`, undefined, key)).status, 409);

  const subscription = { id: 'sub_1', customer: 'cus_1', status: 'past_due' };
  await stripe('customer.subscription.updated', subscription, { at: start + 1000 });
  assert.equal(await state(), 'paid');
  await stripe('customer.subscription.updated', { ...subscription, status: 'active', cancel_at_period_end: true, items: { data: [{ current_period_end: 1900000000 }] } }, { at: start + 2000 });
  const view = await (await call('GET', `/api/studio/${slug}`, undefined, key)).json();
  assert.equal(view.ends, 1900000000000);
  assert.equal(view.pastDue, false);
  await stripe('customer.subscription.deleted', { ...subscription, status: 'canceled' }, { at: start + 3000 });
  assert.equal(await state(), 'paused');

  // An event that arrives late changes nothing.
  await stripe('customer.subscription.updated', { ...subscription, status: 'active' }, { at: start + 1500 });
  await stripe('checkout.session.completed', bought(slug), { at: start });
  assert.equal(await state(), 'paused');
  assert.equal((await call('DELETE', `/api/studio/${slug}`, undefined, key)).status, 200);
  assert.equal((await call('GET', `/api/studio/${slug}`, undefined, key)).status, 404);
});

test('the events of one purchase can arrive in any order', async () => {
  const events = (slug, id) => [
    ['customer.subscription.created', { id, customer: 'cus_1', status: 'incomplete' }],
    ['checkout.session.completed', bought(slug, id)],
    ['customer.subscription.updated', { id, customer: 'cus_1', status: 'active' }],
  ];
  const at = Date.now();
  for (const [n, order] of [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].entries()) {
    const { slug } = await studios.create(PAGE);
    const list = events(slug, `sub_${n}`);
    for (const i of order) assert.equal((await stripe(...list[i], { at })).status, 200);
    const { paid } = await studios.status(await studios.find(slug));
    assert.equal(paid, true, order.join());
  }
});

test('a bank payment counts once it has arrived', async () => {
  const { slug } = await studios.create(PAGE);
  await stripe('checkout.session.completed', { ...bought(slug), payment_status: 'unpaid' });
  assert.equal((await studios.status(await studios.find(slug))).paid, false);
  await stripe('customer.subscription.updated', { id: 'sub_1', status: 'active' });
  assert.equal((await studios.status(await studios.find(slug))).paid, true);
});

test('only Stripe can report payments', async () => {
  const { slug } = await studios.create(PAGE);
  const paid = async () => (await studios.status(await studios.find(slug))).paid;
  assert.equal((await stripe('checkout.session.completed', bought(slug), { secret: 'other' })).status, 400);
  assert.equal((await stripe('checkout.session.completed', bought('other'), { change: (body) => body.replace('other', slug) })).status, 400);
  assert.equal((await call('POST', '/api/stripe', { type: 'x' })).status, 400);
  assert.equal(await paid(), false);
  // Events about other things are accepted and ignored, so that Stripe does not send them again.
  assert.equal((await stripe('invoice.paid', { id: 'in_1' })).status, 200);
  assert.equal((await stripe('checkout.session.completed', { ...bought(slug), mode: 'payment', subscription: null })).status, 200);
  assert.equal(await paid(), false);
});

test('a purchase without a page can be attached to one later', async () => {
  const { slug } = await studios.create(PAGE);
  await stripe('checkout.session.completed', bought(null));
  await stripe('checkout.session.completed', bought('no-such-page', 'sub_2'));
  assert.equal((await studios.status(await studios.find(slug))).paid, false);
  await studios.attach('sub_1', slug);
  assert.equal((await studios.status(await studios.find(slug))).paid, true);
  await assert.rejects(studios.attach('sub_9', slug), /not reported/);
  await assert.rejects(studios.attach('sub_2', 'no-such-page'), /no page/);
});

test('a lost edit link is replaced', async () => {
  const { slug, key } = await studios.create(PAGE);
  const next = await studios.renewKey(slug);
  await assert.rejects(studios.open(slug, key));
  assert.equal((await studios.open(slug, next)).slug, slug);
});

test('checks are counted by month, with only names from the list', async () => {
  const { slug } = await studios.create(PAGE);
  const other = '4111 1111 1111 1111';
  assert.equal(await studios.count(slug, { verdict: 'avoid', found: ['Algae', 'Algae', other], label: 'x' }), true);
  await studios.count(slug, { verdict: 'clear', found: ['constructor'] });
  assert.equal(await studios.count(slug, { verdict: '__proto__' }), false);
  assert.equal(await studios.count('nobody', { verdict: 'clear' }), false);
  time += 25 * DAY;
  await studios.extend(slug, 1);
  await studios.count(slug, { verdict: 'avoid', found: ['Coconut oil'] });
  await studios.count(slug, { verdict: 'avoid', found: ['Coconut oil'] });
  assert.deepEqual(await studios.counts(slug), [
    { month: '2027-02', checks: 2, verdicts: { avoid: 2 }, items: { 'Coconut oil': 2 } },
    { month: '2027-01', checks: 2, verdicts: { avoid: 1, clear: 1 }, items: { Algae: 1, constructor: 1 } },
  ]);
  const { slug: live } = await make();
  assert.deepEqual(await (await call('POST', `/api/checks/${live}`, { verdict: 'clear' })).json(), { counted: true });
});

test('old pages are deleted, with their counts, and paid ones are kept', async () => {
  const { slug } = await studios.create(PAGE);
  const { slug: paid } = await studios.create(PAGE);
  await studios.count(slug, { verdict: 'clear' });
  await studios.subscription('sub_1', time, { status: 'active', slug: paid });
  time += (PLAN.trialDays + PLAN.keptDays) * DAY - 1;
  assert.deepEqual(await studios.cleanUp(), []);
  time += 2;
  assert.deepEqual(await studios.cleanUp(), [slug]);
  assert.deepEqual(await studios.counts(slug), []);

  await studios.subscription('sub_1', time, { status: 'canceled' });
  time += PLAN.keptDays * DAY - 1;
  assert.deepEqual(await studios.cleanUp(), []);
  time += 2;
  assert.deepEqual(await studios.cleanUp(), [paid]);
});

test('a flood of new pages is stopped', async () => {
  await studios.stores.counts.setJSON('new/2027-01-10', { pages: NEW_PAGES_A_DAY - 1 });
  await studios.create(PAGE, '192.0.2.1');
  await assert.rejects(studios.create(PAGE, '192.0.2.1'), { status: 503 });
  time += DAY;
  for (let i = 0; i < NEW_PAGES_EACH; i++) await studios.create(PAGE, '192.0.2.1');
  await assert.rejects(studios.create(PAGE, '192.0.2.1'), { status: 503 });
  await studios.create(PAGE, '192.0.2.2');
  const day = await studios.stores.counts.get('new/2027-01-11');
  assert.equal(day.includes('192.0.2'), false);
  time += DAY;
  await studios.cleanUp();
  assert.equal(await studios.stores.counts.get('new/2027-01-11'), null);
});

test('a change made in another window is not overwritten', async () => {
  const made = await make();
  const change = (intro, updated) =>
    call('PUT', `/api/studio/${made.slug}`, { ...PAGE, config: { ...CONFIG, intro }, updated }, made.key);
  const first = await change('one', made.updated);
  assert.equal(first.status, 200);
  assert.equal((await change('two', made.updated)).status, 409);
  assert.equal((await change('two', (await first.json()).updated)).status, 200);
});

test('a cancelled page can be deleted, and nobody else gets its address', async () => {
  const { slug, key } = await studios.create(PAGE);
  await studios.subscription('sub_1', time, { status: 'active', slug });
  await assert.rejects(studios.remove(slug, key), { status: 409 });
  await studios.subscription('sub_1', time + 1, { status: 'active', ends: time + 300 * DAY });
  await studios.remove(slug, key);
  assert.equal(await studios.find(slug), null);
  assert.notEqual((await studios.create(PAGE)).slug, slug);
});

test('a cancelled subscription ends, even when Stripe’s last message is lost', async () => {
  const { slug } = await studios.create(PAGE);
  const status = async () => studios.status(await studios.find(slug));
  const ends = time + 30 * DAY;
  await studios.subscription('sub_1', time, { status: 'active', ends, slug });
  time = ends + 2 * DAY;
  assert.equal((await status()).state, 'paid');
  time = ends + 4 * DAY;
  const { state, stopped } = await status();
  assert.deepEqual([state, stopped], ['paused', ends]);
  // Stripe never continues one that has ended.
  await studios.subscription('sub_1', time, { status: 'canceled' });
  await studios.subscription('sub_1', time, { status: 'active' });
  assert.equal((await status()).state, 'paused');
});

test('the page for the subscription opens for the address that paid', async () => {
  const made = await make();
  await stripe('checkout.session.completed', { ...bought(made.slug), customer_details: { email: 'jane@example.com' } });
  const read = async () => (await call('GET', `/api/studio/${made.slug}`, undefined, made.key)).json();
  process.env.STUDIO_PORTAL_LINK = 'https://billing.stripe.com/p/login/test';
  try {
    await call('PUT', `/api/studio/${made.slug}`, { ...PAGE, email: 'new@example.com' }, made.key);
    assert.match((await read()).pay.portal, /prefilled_email=jane%40example\.com$/);
  } finally {
    delete process.env.STUDIO_PORTAL_LINK;
  }
});

test('nothing is sold while payments could not be reported', async () => {
  delete process.env.STRIPE_WEBHOOK_SECRET;
  try {
    assert.equal((await make()).pay.monthly, null);
  } finally {
    process.env.STRIPE_WEBHOOK_SECRET = SECRET;
  }
});

test('a subscription that Stripe can still charge keeps the page', async () => {
  const { slug, key } = await studios.create(PAGE);
  await studios.subscription('sub_1', time, { status: 'active', slug });
  for (const status of ['unpaid', 'paused', 'incomplete']) {
    await studios.subscription('sub_1', ++time, { status });
    const { live, paid, waiting } = await studios.status(await studios.find(slug));
    assert.deepEqual([live, paid, waiting], [true, false, true], status);
    await assert.rejects(studios.remove(slug, key), { status: 409 });
  }
  time += 400 * DAY;
  assert.equal((await studios.status(await studios.find(slug))).live, false);
  assert.deepEqual(await studios.cleanUp(), []);
  await studios.subscription('sub_1', time, { status: 'canceled' });
  // The edit page offers to subscribe again when a payment was reported, even one that failed.
  const { waiting, reported } = await studios.status(await studios.find(slug));
  assert.deepEqual([waiting, reported], [false, 1]);
  await studios.remove(slug, key);
});

test('test payments count only while the site has test links', async () => {
  const made = await make();
  const state = async () => (await (await call('GET', `/api/studio/${made.slug}`, undefined, made.key)).json()).state;
  const body = { type: 'checkout.session.completed', livemode: false, created: 1, data: { object: bought(made.slug) } };
  const [id, at, news] = subscriptionNews(body);
  await studios.subscription(id, at, news);
  assert.equal(await state(), 'paid');
  const link = process.env.STUDIO_MONTHLY_LINK;
  process.env.STUDIO_MONTHLY_LINK = 'https://buy.stripe.com/live';
  try {
    assert.equal(await state(), 'trial');
  } finally {
    process.env.STUDIO_MONTHLY_LINK = link;
  }
});

test('one connection counts as one sender', () => {
  assert.equal(network('192.0.2.1'), '192.0.2.1');
  assert.equal(network('::ffff:192.0.2.1'), '::ffff:192.0.2.1');
  assert.equal(network('2001:db8:1:2:3:4:5:6'), '2001:db8:1:2');
  assert.equal(network('2001:0db8:1:2::9'), '2001:db8:1:2');
  assert.equal(network('2001:db8::9'), '2001:db8:0:0');
  assert.notEqual(network('2001:db8:1:2::9'), network('2001:db8:1:3::9'));
  assert.equal(network('::1'), '::1');
  assert.equal(network(''), '');
});

test('a page that is paid for while old ones are deleted is kept', async () => {
  const { slug } = await studios.create(PAGE);
  time += (PLAN.trialDays + PLAN.keptDays + 1) * DAY;
  const all = studios.all.bind(studios);
  studios.all = async () => {
    const found = await all();
    await studios.subscription('sub_1', time, { status: 'active', slug });
    return found;
  };
  assert.deepEqual(await studios.cleanUp(), []);
  assert.ok(await studios.find(slug));
});

/** A store that decides about simultaneous writes as Netlify does. The local one does not. */
class MemoryStore {
  records = new Map();
  writes = 0;

  async getWithMetadata(key) {
    await new Promise((resolve) => setTimeout(resolve, Math.random() * 5));
    const record = this.records.get(key);
    return record ? { data: JSON.parse(record.text), etag: record.etag, metadata: {} } : null;
  }

  async get(key) {
    return (await this.getWithMetadata(key))?.data ?? null;
  }

  async setJSON(key, data, { onlyIfNew, onlyIfMatch } = {}) {
    await new Promise((resolve) => setTimeout(resolve, Math.random() * 5));
    const etag = this.records.get(key)?.etag;
    if ((onlyIfNew && etag) || (onlyIfMatch && onlyIfMatch !== etag)) return { modified: false };
    this.records.set(key, { text: JSON.stringify(data), etag: String(++this.writes) });
    return { modified: true };
  }
}

test('changes made at the same time are all kept', async () => {
  const stores = { studios: new MemoryStore(), subscriptions: new MemoryStore(), counts: new MemoryStore() };
  const busy = new Studios(stores, () => time);
  const made = await Promise.all(Array.from({ length: 4 }, () => busy.create(PAGE)));
  assert.equal(new Set(made.map(({ slug }) => slug)).size, 4);
  const [{ slug, key }] = made;
  await Promise.all([
    ...Array.from({ length: 5 }, () => busy.count(slug, { verdict: 'avoid', found: ['Algae'] })),
    busy.edit(slug, key, { ...PAGE, email: 'new@example.com' }),
    busy.subscription('sub_1', time, { status: 'active', slug }),
    busy.subscription('sub_1', time + 1, { status: 'past_due' }),
  ]);
  const counts = await stores.counts.get(`checks/${slug}/2027-01`);
  assert.deepEqual([counts.checks, counts.items.Algae], [5, 5]);
  const studio = await busy.find(slug);
  assert.deepEqual([studio.email, studio.subscriptions], ['new@example.com', ['sub_1']]);
  assert.equal((await stores.subscriptions.get('sub_1')).status, 'past_due');
});

test('the script for the owner lists, extends, connects and removes pages', async () => {
  const { run } = await import('../scripts/studios.mjs');
  const { slug, key } = await studios.create(PAGE);
  assert.match(await run(studios, ['list']), /fern-and-clay +Fern & Clay +owner@example\.com +2027-01-10 +trial +2027-01-24\n\n1 pages, 0 paying/);
  assert.equal(await run(studios, ['extend', slug, '30']), 'fern-and-clay is free until 2027-02-09.');
  const link = await run(studios, ['link', slug]);
  await assert.rejects(studios.open(slug, key), { status: 404 });
  await studios.open(slug, link.split(`#${slug}.`)[1]);
  await studios.subscription('sub_lost', time, { status: 'active' });
  assert.equal(await run(studios, ['attach', 'sub_lost', slug]), 'sub_lost now pays for fern-and-clay.');
  assert.match(await run(studios, ['list']), / paid\n\n1 pages, 1 paying/);
  await assert.rejects(run(studios, ['remove', slug]), { status: 409 });
  const { slug: other } = await studios.create({ ...PAGE, config: { ...CONFIG, name: 'Other' } });
  await run(studios, ['attach', 'sub_lost', other]);
  assert.equal((await studios.status(await studios.find(slug))).paid, false);
  await run(studios, ['attach', 'sub_lost', slug]);
  await studios.subscription('sub_none', time, { status: 'active' });
  assert.match(await run(studios, ['list']), /pay for no page.*: sub_none$/);
  for (const days of ['0', '-3', '100000000', '1.5']) await assert.rejects(run(studios, ['extend', slug, days]), { status: 400 });
  await studios.subscription('sub_lost', time + 1, { status: 'canceled' });
  await run(studios, ['remove', slug]);
  assert.equal(await studios.find(slug), null);
  await assert.rejects(run(studios, ['extend', slug]), { status: 400 });
  await assert.rejects(run(studios, ['constructor']), { status: 400 });
});
