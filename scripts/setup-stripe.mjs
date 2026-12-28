/**
 * Sets up everything that Rebound Studio needs in a Stripe account, and prints the values that
 * the site needs from it. Running it again changes only what is missing or out of date.
 *
 *   STRIPE_SECRET_KEY=sk_test_… node scripts/setup-stripe.mjs https://rebound-ai.com
 *
 * When the payment links lead to another site already, it stops. `--move` after the address makes
 * them lead to this one.
 */
import { fileURLToPath } from 'node:url';
import { PLAN } from '../public/js/plan.js';

const PRODUCT = 'rebound_studio';
const EVENTS = [
  'checkout.session.completed',
  'customer.subscription.created',
  'customer.subscription.updated',
  'customer.subscription.deleted',
  'customer.subscription.paused',
  'customer.subscription.resumed',
];

/** Stripe reads nested values as `a[b][0]=c`. */
function fields(value, name = '') {
  if (value === null || typeof value !== 'object') return [[name, String(value)]];
  return Object.entries(value).flatMap(([key, inner]) =>
    fields(inner, name ? `${name}[${key}]` : key),
  );
}

function api(key, base = 'https://api.stripe.com') {
  return async (method, path, values = {}) => {
    const body = new URLSearchParams(fields(values));
    const get = method === 'GET';
    const response = await fetch(`${base}/v1/${path}${get && body.size ? `?${body}` : ''}`, {
      method,
      headers: { Authorization: `Bearer ${key}`, 'Stripe-Version': '2024-06-20' },
      ...(!get && { body }),
    });
    const answer = await response.json();
    if (response.ok) return answer;
    if (get && response.status === 404) return null;
    throw new Error(`Stripe refused ${method} ${path}: ${answer.error?.message ?? response.status}`);
  };
}

/**
 * Returns the values for the site's environment. `stripe` is the function that `api` returns.
 * `move` allows changing payment links that lead to another site.
 */
export async function setUp(stripe, site, { move = false } = {}) {
  const { data: links } = await stripe('GET', 'payment_links', { active: true, limit: 100 });
  const ours = links.filter(({ metadata }) => metadata?.rebound?.startsWith(`${PRODUCT}_`));
  const other = ours
    .map((link) => link.after_completion?.redirect?.url)
    .find((url) => url && new URL(url).origin !== site);
  if (other && !move)
    throw new Error(
      `The payment links in this account lead to ${new URL(other).origin}. To make them lead to ${site}, run this again with --move.`,
    );

  if (!(await stripe('GET', `products/${PRODUCT}`)))
    await stripe('POST', 'products', {
      id: PRODUCT,
      name: 'Rebound Studio',
      description: 'An ingredient checker page with your own avoid list, name and logo.',
      url: `${site}/studio/`,
    });

  const paid = `${site}/studio/edit/?paid=1`;
  const link = async (interval, dollars) => {
    const name = `${PRODUCT}_${interval}_${dollars}`;
    const { data: prices } = await stripe('GET', 'prices', { lookup_keys: [name], active: true });
    const price =
      prices.find(({ lookup_key: key }) => key === name) ??
      (await stripe('POST', 'prices', {
        product: PRODUCT,
        currency: 'usd',
        unit_amount: dollars * 100,
        recurring: { interval },
        tax_behavior: 'exclusive',
        lookup_key: name,
        // In case that an archived price still has it.
        transfer_lookup_key: true,
      }));
    const after = { type: 'redirect', redirect: { url: paid } };
    const known = ours.find(({ metadata }) => metadata.rebound === name);
    // Links with an earlier price would go on selling at it.
    for (const { id, metadata } of ours)
      if (metadata.rebound.startsWith(`${PRODUCT}_${interval}_`) && metadata.rebound !== name)
        await stripe('POST', `payment_links/${id}`, { active: false });
    if (known && known.after_completion?.redirect?.url !== paid)
      await stripe('POST', `payment_links/${known.id}`, { after_completion: after });
    return (
      known ??
      (await stripe('POST', 'payment_links', {
        line_items: [{ price: price.id, quantity: 1 }],
        after_completion: after,
        allow_promotion_codes: true,
        metadata: { rebound: name },
      }))
    ).url;
  };
  const monthly = await link('month', PLAN.monthly);
  const yearly = await link('year', PLAN.yearly);

  const { data: portals } = await stripe('GET', 'billing_portal/configurations', {
    active: true,
    limit: 100,
  });
  const portal =
    portals.find(({ metadata }) => metadata?.rebound === PRODUCT) ??
    (await stripe('POST', 'billing_portal/configurations', {
      business_profile: {
        privacy_policy_url: `${site}/privacy-policy`,
        terms_of_service_url: `${site}/terms-of-service`,
      },
      default_return_url: `${site}/studio/edit/`,
      features: {
        customer_update: { enabled: true, allowed_updates: ['email', 'address', 'tax_id'] },
        invoice_history: { enabled: true },
        payment_method_update: { enabled: true },
        subscription_cancel: { enabled: true, mode: 'at_period_end' },
      },
      login_page: { enabled: true },
      metadata: { rebound: PRODUCT },
    }));

  const url = `${site}/api/stripe`;
  const { data: hooks } = await stripe('GET', 'webhook_endpoints', { limit: 100 });
  const known = hooks.find((hook) => hook.url === url);
  // Stripe turns a webhook off when the site has not answered for days.
  if (known && (known.status === 'disabled' || EVENTS.some((event) => !known.enabled_events.includes(event))))
    await stripe('POST', `webhook_endpoints/${known.id}`, { enabled_events: EVENTS, disabled: false });
  const hook = known ?? (await stripe('POST', 'webhook_endpoints', { url, enabled_events: EVENTS }));

  return {
    STUDIO_MONTHLY_LINK: monthly,
    STUDIO_YEARLY_LINK: yearly,
    STUDIO_PORTAL_LINK: portal.login_page.url,
    // Stripe shows it only when the webhook is made.
    STRIPE_WEBHOOK_SECRET: hook.secret ?? null,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const key = process.env.STRIPE_SECRET_KEY;
  const site = process.argv[2]?.replace(/\/+$/, '');
  if (!key || !/^https:\/\/[^/]+$/.test(site ?? '')) {
    console.error('Usage: STRIPE_SECRET_KEY=sk_… node scripts/setup-stripe.mjs https://your-site [--move]');
    process.exit(1);
  }
  const { STRIPE_WEBHOOK_SECRET: secret, ...links } = await setUp(
    api(key, process.env.STRIPE_API_BASE),
    site,
    { move: process.argv.includes('--move') },
  );
  console.log('Set these in Netlify, under Site configuration, Environment variables:\n');
  for (const [name, value] of Object.entries(links)) console.log(`${name}=${value}`);
  console.log(
    secret
      ? `STRIPE_WEBHOOK_SECRET=${secret}`
      : `\nThe webhook existed already. If STRIPE_WEBHOOK_SECRET isn't set, copy the signing secret of
${site}/api/stripe from the Stripe dashboard, under Developers, Webhooks.`,
  );
}
