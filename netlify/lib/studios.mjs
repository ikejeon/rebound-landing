/**
 * Studio pages and who pays for them, in three stores:
 *
 * - `studios`: one record per page, by its slug
 * - `subscriptions`: what Stripe last said about each subscription, by its ID
 * - `counts`: how often each page was used in a month, how many pages were made in a day, and the
 *   addresses of deleted pages, which nobody else gets
 *
 * There are no accounts. Whoever has the key of a page can edit it; only its hash is kept.
 */
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { PLAN, SUPPORT } from '../../public/js/plan.js';
import { isEmail, line, readConfig } from '../../public/js/studio-config.js';

const DAY = 24 * 60 * 60 * 1000;
// A studio starts a page once. Far more of them on one day are not studios.
export const NEW_PAGES_A_DAY = 2000;
export const NEW_PAGES_EACH = 20;
// Stripe reports the end of a cancelled subscription. This is how long it may be late.
const GRACE = 3 * DAY;
const MAX_TRIES = 8;
const LIVE = new Set(['active', 'trialing', 'past_due']);
// Stripe charges nothing more for these. Any other subscription can come back to life.
const ENDED = new Set(['canceled', 'incomplete_expired']);
const RESERVED = new Set(['sample']);
const SLUG = /^[a-z0-9](?:[a-z0-9-]{0,58}[a-z0-9])?$/;
const VERDICTS = new Set(['avoid', 'check', 'partial', 'clear']);

/** An answer other than success, with a message for the person who asked. */
export class Refusal extends Error {
  constructor(status, message, details = {}) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

const hash = (text) => createHash('sha256').update(text).digest('hex');
const month = (time) => new Date(time).toISOString().slice(0, 7);

function matches(key, keyHash) {
  return timingSafeEqual(Buffer.from(hash(String(key))), Buffer.from(keyHash));
}

/**
 * Who sends a request, as far as they can't change it at will: one connection has a single IPv4
 * address, but a whole range of IPv6 addresses that share the first half.
 */
export function network(ip) {
  if (!ip.includes(':') || ip.includes('.')) return ip;
  const [start, end] = ip.split('::').map((part) => (part ? part.split(':') : []));
  const groups = end
    ? [...start, ...Array(Math.max(0, 8 - start.length - end.length)).fill('0'), ...end]
    : start;
  const half = groups.slice(0, 4).map((group) => parseInt(group, 16).toString(16));
  return half.every((group) => group === '0') ? ip : half.join(':');
}

/** The part of a page's address that comes from its name: "Fern & Clay" is "fern-and-clay". */
export function slugFor(name) {
  return name
    .normalize('NFKD')
    .replace(/\p{M}+/gu, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 40)
    .replace(/^-+|-+$/g, '');
}

export class Studios {
  /**
   * `stores` holds the three Netlify Blobs stores; `now` gives the time in milliseconds. While the
   * site is `testing` payments, subscriptions made in Stripe's test mode count. Later they don't.
   */
  constructor(stores, now = Date.now, { testing = false } = {}) {
    this.stores = stores;
    this.now = now;
    this.testing = testing;
  }

  /**
   * Changes a stored record without losing a change made at the same time. `change` gets the
   * record or null, and returns the new one, or null to leave it as it is.
   */
  async change(store, key, change) {
    for (let i = 0; i < MAX_TRIES; i++) {
      const found = await store.getWithMetadata(key, { type: 'json', consistency: 'strong' });
      const next = await change(found?.data ?? null);
      if (next === null) return found?.data ?? null;
      const condition = found ? { onlyIfMatch: found.etag } : { onlyIfNew: true };
      const { modified } = await store.setJSON(key, next, condition);
      if (modified) return next;
      await new Promise((resolve) => setTimeout(resolve, 20 * 2 ** i * Math.random()));
    }
    throw new Error(`${key} kept changing`);
  }

  async find(slug) {
    if (!SLUG.test(slug) || RESERVED.has(slug)) return null;
    return this.stores.studios.get(slug, { type: 'json', consistency: 'strong' });
  }

  /**
   * Makes a page and returns its record with the `key` to edit it, which is shown only now. `from`
   * is the network address that asks: one of them can't use up what all may make in a day.
   */
  async create(input, from = '') {
    const { config, email } = this.checked(input);
    const today = new Date(this.now()).toISOString().slice(0, 10);
    const sender = hash(`${today} ${network(from)}`).slice(0, 16);
    await this.change(this.stores.counts, `new/${today}`, (day) => {
      const { pages = 0, senders = {} } = day ?? {};
      const isFull = pages >= NEW_PAGES_A_DAY;
      if (isFull) console.error(`${pages} pages were made today. No more are accepted.`);
      if (isFull || (senders[sender] ?? 0) >= NEW_PAGES_EACH)
        throw new Refusal(503, `Too many pages were made today. Try again tomorrow, or write to ${SUPPORT}.`);
      return { pages: pages + 1, senders: { ...senders, [sender]: (senders[sender] ?? 0) + 1 } };
    });
    const key = randomBytes(16).toString('base64url');
    const created = this.now();
    const base = slugFor(config.name) || 'studio';
    const isTaken = RESERVED.has(base) || (await this.stores.counts.get(`gone/${base}`));
    for (let i = 0; i < MAX_TRIES; i++) {
      const slug = i || isTaken ? `${base}-${randomBytes(2).toString('hex')}` : base;
      const studio = {
        slug,
        keyHash: hash(key),
        created,
        updated: created,
        trialEnds: created + PLAN.trialDays * DAY,
        email,
        config,
        subscriptions: [],
      };
      const { modified } = await this.stores.studios.setJSON(slug, studio, { onlyIfNew: true });
      if (modified) return { ...studio, key };
    }
    throw new Error('No free address was found');
  }

  /** What was entered, or a refusal that lists what to correct. */
  checked(input) {
    const { config, problems } = readConfig(input?.config);
    const email = line(input?.email, 254);
    if (!isEmail(email))
      problems.push({ field: 'owner', message: 'Enter your email address, so that we can reach you.' });
    if (problems.length) throw new Refusal(422, problems[0].message, { problems });
    return { config, email };
  }

  /** The page's record, for someone who has its key. */
  async open(slug, key) {
    const studio = await this.find(slug);
    if (!studio || !key || !matches(key, studio.keyHash))
      throw new Refusal(404, 'This edit link does not work. Check that you copied all of it.');
    return studio;
  }

  async edit(slug, key, input) {
    await this.open(slug, key);
    const { config, email } = this.checked(input);
    return this.existing(slug, (studio) => {
      if (input.updated && input.updated !== studio.updated)
        throw new Refusal(409, 'This page was changed in another window. Reload to see it, then make your change again.');
      return { ...studio, config, email, updated: Math.max(this.now(), studio.updated + 1) };
    });
  }

  async remove(slug, key) {
    const studio = await this.open(slug, key);
    if ((await this.status(studio)).renews)
      throw new Refusal(409, 'Cancel your subscription first. Then you can delete the page.');
    await this.erase(slug);
  }

  async erase(slug) {
    const { blobs } = await this.stores.counts.list({ prefix: `checks/${slug}/` });
    await Promise.all(blobs.map(({ key }) => this.stores.counts.delete(key)));
    // Its link can still be on cards and profiles, so no other studio gets this address.
    await this.stores.counts.setJSON(`gone/${slug}`, true);
    await this.stores.studios.delete(slug);
  }

  /** Whether clients can use the page, until when without paying, and what Stripe says. */
  async status(studio) {
    const subscriptions = await Promise.all(
      studio.subscriptions.map((id) =>
        this.stores.subscriptions.get(id, { type: 'json', consistency: 'strong' }),
      ),
    );
    const known = subscriptions.filter((each) => each && (!each.test || this.testing));
    const open = known.filter(
      ({ status, ends }) => !ENDED.has(status) && !(ends && ends + GRACE < this.now()),
    );
    const live = open.filter(({ status }) => LIVE.has(status));
    const paid = live.length > 0;
    const trial = !paid && studio.trialEnds > this.now();
    return {
      state: paid ? 'paid' : trial ? 'trial' : 'paused',
      live: paid || trial,
      paid,
      // A bank payment is on its way, or Stripe gave up on a card but keeps the subscription.
      waiting: !paid && open.length > 0,
      renews: open.some(({ ends }) => !ends),
      // How many subscriptions Stripe has reported for the page, those that ended included.
      reported: known.length,
      payer: [...live, ...open, ...known].find(({ email }) => email)?.email ?? null,
      pastDue: paid && live.every(({ status }) => status === 'past_due'),
      // Set when the subscription was cancelled and runs until the end of what was paid.
      ends: paid && live.every(({ ends }) => ends) ? Math.max(...live.map(({ ends }) => ends)) : null,
      stopped: paid
        ? null
        : Math.max(
            studio.trialEnds,
            ...known.filter(({ paidOnce }) => paidOnce).map(({ status, at, ends }) => (LIVE.has(status) ? ends : at)),
          ),
    };
  }

  /**
   * Counts one check of a client: what came of it, and which names of the studio's list were on
   * the label. Nothing else is accepted, so nothing about the client or the product is kept.
   */
  async count(slug, { verdict, found } = {}) {
    const studio = await this.find(slug);
    if (!studio || !VERDICTS.has(verdict) || !(await this.status(studio)).live) return false;
    const names = new Set(studio.config.lists.flatMap((list) => list.items.map((i) => i.name)));
    const listed = new Set((Array.isArray(found) ? found : []).filter((name) => names.has(name)));
    await this.change(this.stores.counts, `checks/${slug}/${month(this.now())}`, (counts) => {
      const next = counts ?? { checks: 0, verdicts: {}, items: {} };
      next.checks++;
      next.verdicts[verdict] = (next.verdicts[verdict] ?? 0) + 1;
      for (const name of listed)
        next.items[name] = (Object.hasOwn(next.items, name) ? next.items[name] : 0) + 1;
      return next;
    });
    return true;
  }

  /** Counts by month, the newest first. */
  async counts(slug, months = 6) {
    const { blobs } = await this.stores.counts.list({ prefix: `checks/${slug}/` });
    const keys = blobs.map(({ key }) => key).sort().reverse().slice(0, months);
    const found = await Promise.all(
      keys.map((key) => this.stores.counts.get(key, { type: 'json', consistency: 'strong' })),
    );
    return keys.map((key, i) => ({ month: key.slice(-7), ...found[i] }));
  }

  /**
   * Notes what Stripe says about a subscription. Its messages can arrive late, twice or in
   * another order, so an older one never replaces a newer one. The one about the purchase says
   * which page the subscription is for.
   */
  async subscription(id, at, { status, ends, slug, customer, email, test }) {
    const page = slug && (await this.find(slug)) ? slug : null;
    const record = await this.change(this.stores.subscriptions, id, (known) => {
      const next = known ?? { slug: null, customer: null, status: 'incomplete', at: 0, ends: null };
      if (page) next.slug ??= page;
      if (customer) next.customer = customer;
      if (email) next.email = email;
      if (test) next.test = true;
      // Stripe never continues one that has ended.
      if (at >= next.at && status && next.status !== 'canceled') Object.assign(next, { status, at, ends: ends ?? null });
      if (LIVE.has(next.status)) next.paidOnce = true;
      return next;
    });
    if (record.slug)
      await this.change(this.stores.studios, record.slug, (studio) =>
        !studio || studio.subscriptions.includes(id)
          ? null
          : { ...studio, subscriptions: [...studio.subscriptions, id] },
      );
    return record;
  }

  /** Every page's record with its status. */
  async all() {
    const { blobs } = await this.stores.studios.list();
    const found = [];
    for (let i = 0; i < blobs.length; i += 20)
      found.push(
        ...(await Promise.all(
          blobs.slice(i, i + 20).map(async ({ key: slug }) => {
            const studio = await this.find(slug);
            return studio && { ...studio, status: await this.status(studio) };
          }),
        )),
      );
    return found.filter(Boolean);
  }

  /** Deletes pages that nobody has paid for in a long time. */
  async cleanUp() {
    const isOld = ({ live, waiting, stopped }) =>
      !live && !waiting && stopped + PLAN.keptDays * DAY < this.now();
    const deleted = [];
    for (const { slug } of (await this.all()).filter(({ status }) => isOld(status))) {
      // Someone may have paid since the list was made.
      const studio = await this.find(slug);
      if (!studio || !isOld(await this.status(studio))) continue;
      await this.erase(slug);
      deleted.push(slug);
    }
    const today = `new/${new Date(this.now()).toISOString().slice(0, 10)}`;
    const { blobs } = await this.stores.counts.list({ prefix: 'new/' });
    for (const { key } of blobs) if (key < today) await this.stores.counts.delete(key);
    return deleted;
  }

  /** Subscriptions that are running but pay for no page: bought without a page, or for a deleted one. */
  async unattached() {
    const { blobs } = await this.stores.subscriptions.list();
    const found = [];
    for (const { key: id } of blobs) {
      const record = await this.stores.subscriptions.get(id, { type: 'json', consistency: 'strong' });
      if (!record || !LIVE.has(record.status) || record.ends || (record.test && !this.testing)) continue;
      if (!record.slug || !(await this.find(record.slug))) found.push(id);
    }
    return found;
  }

  /** For the owner: a new key for a page whose edit link was lost. The old link stops working. */
  async renewKey(slug) {
    const key = randomBytes(16).toString('base64url');
    await this.existing(slug, (studio) => ({ ...studio, keyHash: hash(key) }));
    return key;
  }

  /** For the owner: lets a page run without paying until so many days from now. */
  async extend(slug, days) {
    const trialEnds = this.now() + days * DAY;
    return this.existing(slug, (studio) => ({ ...studio, trialEnds }));
  }

  /** For the owner: the page that a subscription pays for, when it was bought without its link. */
  async attach(id, slug) {
    await this.existing(slug, () => null);
    let before = null;
    await this.change(this.stores.subscriptions, id, (known) => {
      if (!known) throw new Refusal(404, `Stripe has not reported a subscription ${id}.`);
      before = known.slug;
      return { ...known, slug };
    });
    if (before && before !== slug)
      await this.change(this.stores.studios, before, (studio) =>
        studio && { ...studio, subscriptions: studio.subscriptions.filter((each) => each !== id) },
      );
    return this.existing(slug, (studio) => ({
      ...studio,
      subscriptions: [...new Set([...studio.subscriptions, id])],
    }));
  }

  existing(slug, change) {
    return this.change(this.stores.studios, slug, (studio) => {
      if (!studio) throw new Refusal(404, `There is no page ${slug}.`);
      return change(studio);
    });
  }
}
