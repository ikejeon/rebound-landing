/** Counts how a studio's page is used. See `Studios.count` for the little that is kept. */
import { json, respond, sent } from '../lib/http.mjs';
import { openStudios } from '../lib/stores.mjs';

export const config = {
  path: '/api/checks/:slug',
  method: 'POST',
  rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};

export default (request, { params }) =>
  respond(async () =>
    json({ counted: await openStudios().count(params.slug, await sent(request)) }),
  );
