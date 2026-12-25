import { getStore } from '@netlify/blobs';
import { Studios } from './studios.mjs';

export const STORES = ['studios', 'subscriptions', 'counts'];

/** The studios of this site. `options` give access from outside Netlify: see scripts/studios.mjs. */
export function openStudios(options = {}) {
  return new Studios(
    Object.fromEntries(
      STORES.map((name) => [name, getStore({ name, consistency: 'strong', ...options })]),
    ),
  );
}
