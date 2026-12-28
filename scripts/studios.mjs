/**
 * Looks after studio pages from the command line.
 *
 *   node scripts/studios.mjs list                     every page, the newest first
 *   node scripts/studios.mjs extend <page> <days>     free use until so many days from now
 *   node scripts/studios.mjs link <page>              a new edit link; the old one stops working
 *   node scripts/studios.mjs attach <sub_…> <page>    which page a subscription pays for
 *   node scripts/studios.mjs remove <page>            deletes the page and its counts
 *
 * <page> is the last part of its address. Needs NETLIFY_SITE_ID and NETLIFY_AUTH_TOKEN.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { openStudios } from '../netlify/lib/stores.mjs';
import { Refusal } from '../netlify/lib/studios.mjs';

const day = (time) => new Date(time).toISOString().slice(0, 10);

const COMMANDS = {
  async list(studios) {
    const pages = (await studios.all()).sort((a, b) => b.created - a.created);
    const rows = await Promise.all(
      pages.map(async ({ slug, config, email, created, trialEnds, status }) => {
        const [latest] = await studios.counts(slug, 1);
        const until = status.ends ?? (status.paid ? null : trialEnds);
        return [
          slug,
          config.name,
          email,
          day(created),
          status.pastDue ? 'payment failed' : status.waiting ? 'waiting for payment' : status.state,
          until ? day(until) : '',
          latest ? `${latest.checks} in ${latest.month}` : '',
        ];
      }),
    );
    const heads = ['PAGE', 'NAME', 'EMAIL', 'MADE', 'STATE', 'UNTIL', 'CHECKS'];
    const widths = heads.map((_, i) => Math.max(...[heads, ...rows].map((row) => row[i].length)));
    const lost = await studios.unattached();
    const paying = pages.filter(({ status }) => status.paid).length;
    return [
      ...[heads, ...rows].map((row) => row.map((cell, i) => cell.padEnd(widths[i])).join('  ').trimEnd()),
      '',
      `${pages.length} pages, ${paying} paying`,
      ...(lost.length ? ['', `These subscriptions pay for no page. Attach or refund them: ${lost.join(', ')}`] : []),
    ].join('\n');
  },
  async extend(studios, slug, days) {
    if (!/^\d{1,4}$/.test(days) || !Number(days))
      throw new Refusal(400, 'Say for how many days, from 1 to 9999.');
    return `${slug} is free until ${day((await studios.extend(slug, Number(days))).trialEnds)}.`;
  },
  async link(studios, slug) {
    const key = await studios.renewKey(slug);
    return `${process.env.SITE ?? 'https://rebound-ai.com'}/studio/edit/#${slug}.${key}`;
  },
  async attach(studios, id, slug) {
    await studios.attach(id, slug);
    return `${id} now pays for ${slug}.`;
  },
  async remove(studios, slug) {
    const studio = await studios.find(slug);
    if (!studio) throw new Refusal(404, `There is no page ${slug}.`);
    if ((await studios.status(studio)).renews)
      throw new Refusal(409, 'Someone pays for this page. Cancel the subscription in Stripe first.');
    await studios.erase(slug);
    return `${slug} is deleted.`;
  },
};

export async function run(studios, [command, ...args]) {
  if (!Object.hasOwn(COMMANDS, command ?? '')) throw new Refusal(400, usage());
  if (args.length < COMMANDS[command].length - 1) throw new Refusal(400, usage());
  return COMMANDS[command](studios, ...args);
}

function usage() {
  const [text] = readFileSync(fileURLToPath(import.meta.url), 'utf8').split('*/');
  return text.replace(/^\/\*\*\n|^ \* ?/gm, '').trim();
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { NETLIFY_SITE_ID: siteID, NETLIFY_AUTH_TOKEN: token } = process.env;
  try {
    if (!siteID || !token) throw new Refusal(400, usage());
    console.log(await run(openStudios({ siteID, token }), process.argv.slice(2)));
  } catch (error) {
    if (!(error instanceof Refusal)) throw error;
    console.error(error.message);
    process.exitCode = 1;
  }
}
