/**
 * Makes and edits studio pages. The key from the edit link comes as `Authorization: Bearer <key>`.
 *
 * - `POST /api/studio` with `{config, email}` makes a page and answers with its slug and key
 * - `GET`, `PUT` and `DELETE /api/studio/<slug>` read, change and delete it
 */
import { json, respond, sent } from '../lib/http.mjs';
import { openStudios } from '../lib/stores.mjs';
import { Refusal } from '../lib/studios.mjs';

export const config = {
  path: ['/api/studio', '/api/studio/:slug'],
  rateLimit: { windowLimit: 40, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};

export default (request, { params, ip }) =>
  respond(async () => {
    const studios = openStudios();
    const slug = params?.slug;
    if (!slug) {
      if (request.method !== 'POST') throw new Refusal(405, 'Use POST to make a page.');
      const studio = await studios.create(await sent(request), ip);
      return json({ key: studio.key, ...(await view(studios, studio)) }, 201);
    }
    const key = request.headers.get('authorization')?.match(/^Bearer (\S+)$/)?.[1];
    switch (request.method) {
      case 'GET':
        return json(await view(studios, await studios.open(slug, key)));
      case 'PUT':
        return json(await view(studios, await studios.edit(slug, key, await sent(request))));
      case 'DELETE':
        await studios.remove(slug, key);
        return json({ deleted: true });
      default:
        throw new Refusal(405, 'Use GET, PUT or DELETE.');
    }
  });

/** What someone with the edit link sees. */
async function view(studios, studio) {
  const { slug, config: page, email, trialEnds, updated } = studio;
  const [{ state, waiting, reported, pastDue, ends, payer }, counts] = await Promise.all([
    studios.status(studio),
    studios.counts(slug),
  ]);
  const pay = payLinks(slug, email, payer ?? email);
  return { slug, config: page, email, trialEnds, updated, state, waiting, reported, pastDue, ends, counts, pay };
}

/**
 * Stripe's pages to subscribe and to manage a subscription; null until they are set up. Without
 * the webhook's secret, a payment would not turn the page on, so nothing is sold.
 */
function payLinks(slug, email, payer) {
  const { STUDIO_MONTHLY_LINK, STUDIO_YEARLY_LINK, STUDIO_PORTAL_LINK, STRIPE_WEBHOOK_SECRET } = process.env;
  const link = (address, details) => {
    if (!address) return null;
    const url = new URL(address);
    for (const [name, value] of Object.entries(details)) url.searchParams.set(name, value);
    return url.href;
  };
  const buyer = { client_reference_id: slug, prefilled_email: email };
  return {
    monthly: link(STRIPE_WEBHOOK_SECRET && STUDIO_MONTHLY_LINK, buyer),
    yearly: link(STRIPE_WEBHOOK_SECRET && STUDIO_YEARLY_LINK, buyer),
    portal: link(STUDIO_PORTAL_LINK, { prefilled_email: payer }),
  };
}
