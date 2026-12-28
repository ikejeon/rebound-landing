/** Reads what Stripe sends to the webhook: https://docs.stripe.com/webhooks#verify-manually */
import { createHmac, timingSafeEqual } from 'node:crypto';

const TOLERANCE = 5 * 60; // seconds

/** Whether `header` signs this exact body with the webhook's secret, and recently. */
export function isSigned(body, header, secret, now = Date.now()) {
  if (!secret || !header) return false;
  const fields = header.split(',').map((field) => field.trim().split('='));
  const time = fields.find(([name]) => name === 't')?.[1];
  if (!/^\d+$/.test(time ?? '') || Math.abs(now / 1000 - Number(time)) > TOLERANCE) return false;
  const expected = createHmac('sha256', secret).update(`${time}.${body}`).digest();
  return fields.some(([name, value]) => {
    if (name !== 'v1') return false;
    const given = Buffer.from(value ?? '', 'hex');
    return given.length === expected.length && timingSafeEqual(given, expected);
  });
}

const idOf = (value) => (typeof value === 'string' ? value : (value?.id ?? null));

/** In milliseconds. Stripe counts seconds, and one purchase causes several events in the same one. */
function timeOf({ type, created }) {
  return created * 1000 + (type.endsWith('.created') ? 0 : type.endsWith('.deleted') ? 2 : 1);
}

/** What an event says about a subscription, as arguments for `Studios.subscription`, or null. */
export function subscriptionNews(event) {
  const { type } = event;
  const object = event.data.object;
  const test = event.livemode === false;
  if (type === 'checkout.session.completed') {
    if (object.mode !== 'subscription' || !object.subscription) return null;
    return [
      idOf(object.subscription),
      timeOf(event),
      {
        // Bank debits are paid days later; Stripe then sends the subscription's new status.
        status: object.payment_status === 'unpaid' ? null : 'active',
        slug: object.client_reference_id,
        customer: idOf(object.customer),
        // Buyers can change the address that the page suggested. Stripe knows them by this one.
        email: object.customer_details?.email ?? null,
        test,
      },
    ];
  }
  if (/^customer\.subscription\.(?:created|updated|deleted|paused|resumed)$/.test(type)) {
    const ends = object.cancel_at ?? (object.cancel_at_period_end ? periodEnd(object) : null);
    return [
      object.id,
      timeOf(event),
      {
        status: type.endsWith('.deleted') ? 'canceled' : object.status,
        ends: ends && ends * 1000,
        customer: idOf(object.customer),
        test,
      },
    ];
  }
  return null;
}

/** Newer versions of the Stripe API keep the period with each item. */
function periodEnd(subscription) {
  return subscription.current_period_end ?? subscription.items?.data?.[0]?.current_period_end;
}
