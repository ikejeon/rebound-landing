/** Receives what happens to subscriptions from Stripe. scripts/setup-stripe.mjs registers it. */
import { json, respond } from '../lib/http.mjs';
import { openStudios } from '../lib/stores.mjs';
import { isSigned, subscriptionNews } from '../lib/stripe.mjs';
import { Refusal } from '../lib/studios.mjs';

export const config = { path: '/api/stripe', method: 'POST' };

export default (request) =>
  respond(async () => {
    const body = await request.text();
    const secret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!secret) throw new Refusal(503, 'STRIPE_WEBHOOK_SECRET is not set.');
    if (!isSigned(body, request.headers.get('stripe-signature'), secret))
      throw new Refusal(400, 'The signature is not valid.');
    const news = subscriptionNews(JSON.parse(body));
    if (news) await openStudios().subscription(...news);
    return json({ received: true });
  });
