import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PLAN } from '../public/js/plan.js';
import { setUp } from '../scripts/setup-stripe.mjs';

const SITE = 'https://rebound.test';

/** As much of Stripe as the script uses. */
function account() {
  const kept = {};
  const writes = [];
  const stripe = async (method, path, values = {}) => {
    const [, kind, id] = /^(.*?)(?:\/([a-z]+_\w+))?$/.exec(path);
    const all = (kept[kind] ??= []);
    if (method === 'GET') {
      if (id) return all.find((each) => each.id === id) ?? null;
      return { data: all.filter(({ active }) => !values.active || active) };
    }
    writes.push(`${path}`);
    if (id) return Object.assign(all.find((each) => each.id === id), values);
    const made = { id: `${kind.replace(/\W/g, '')}_${all.length}`, active: true, url: `https://stripe.test/${kind}/${all.length}`, ...values };
    if (kind === 'webhook_endpoints') Object.assign(made, { status: 'enabled', secret: 'whsec_new' });
    if (kind === 'billing_portal/configurations') made.login_page = { enabled: true, url: 'https://stripe.test/portal' };
    all.push(made);
    return made;
  };
  return { stripe, kept, writes };
}

test('running the setup again changes nothing', async () => {
  const { stripe, writes } = account();
  const first = await setUp(stripe, SITE);
  assert.equal(first.STRIPE_WEBHOOK_SECRET, 'whsec_new');
  const count = writes.length;
  const second = await setUp(stripe, SITE);
  assert.equal(writes.length, count);
  assert.equal(second.STUDIO_MONTHLY_LINK, first.STUDIO_MONTHLY_LINK);
});

test('buyers are not sent to another site by mistake', async () => {
  const { stripe, kept, writes } = account();
  await setUp(stripe, SITE);
  const count = writes.length;
  await assert.rejects(setUp(stripe, 'https://preview.test'), /lead to https:\/\/rebound\.test/);
  assert.equal(writes.length, count);
  await setUp(stripe, 'https://preview.test', { move: true });
  for (const link of kept.payment_links) assert.match(link.after_completion.redirect.url, /^https:\/\/preview\.test/);
});

test('links with an old price are turned off, and a webhook that Stripe turned off is turned on', async () => {
  const { stripe, kept } = account();
  await setUp(stripe, SITE);
  kept.payment_links[0].metadata = { rebound: 'rebound_studio_month_1' };
  Object.assign(kept.webhook_endpoints[0], { status: 'disabled' });
  await setUp(stripe, SITE);
  const active = kept.payment_links.filter((link) => link.active).map((link) => link.metadata.rebound);
  assert.deepEqual(active.sort(), [`rebound_studio_month_${PLAN.monthly}`, `rebound_studio_year_${PLAN.yearly}`]);
  assert.equal(kept.webhook_endpoints[0].disabled, false);
});
