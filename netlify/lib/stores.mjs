import { getStore } from '@netlify/blobs';
import { Studios } from './studios.mjs';

export const STORES = ['studios', 'subscriptions', 'counts'];

/** Links to Stripe's test mode say so. While the site has them, anyone can "pay" with a test card. */
const isTesting = () => (process.env.STUDIO_MONTHLY_LINK ?? '').includes('/test_');

/** The studios of this site. `options` give access from outside Netlify: see scripts/studios.mjs. */
export function openStudios(options = {}) {
  return new Studios(
    Object.fromEntries(
      STORES.map((name) => [name, getStore({ name, consistency: 'strong', ...options })]),
    ),
    Date.now,
    { testing: isTesting() },
  );
}
