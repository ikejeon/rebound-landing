/** Whole pages around what a studio entered. */
import { createHash } from 'node:crypto';
import { textOn } from '../../public/js/studio-config.js';
import { escape, studioData, studioPage } from '../../public/js/studio-page.js';

const SITE = 'https://rebound-ai.com';

function respond(html, { status = 200, style = '', noindex = true }) {
  const styles = style
    ? ` 'sha256-${createHash('sha256').update(style).digest('base64')}'`
    : '';
  return new Response(html, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=0, must-revalidate',
      // Studios put their page in a frame on their own site, so any site may frame it.
      'Content-Security-Policy':
        "default-src 'none'; script-src 'self'; style-src 'self'" +
        styles +
        "; font-src 'self'; img-src 'self' data:; connect-src 'self'; worker-src 'self'" +
        "; manifest-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors *",
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'X-Content-Type-Options': 'nosniff',
      ...(noindex && { 'X-Robots-Tag': 'noindex' }),
    },
  });
}

const head = (title, more = '') => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)}</title>
<link rel="preload" href="/fonts/archivo.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/css/site.css">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/img/icon.svg" type="image/svg+xml">
${more}
</head>`;

/** The page of a studio, for its clients. */
export function studioDocument(slug, config, { noindex = true } = {}) {
  const title = `Check a product: ${config.name}`;
  const description =
    config.intro || `Paste an ingredient list and see what ${config.name} wants you to avoid.`;
  const style = `:root{--accent:${config.accent};--on-accent:${textOn(config.accent)}}`;
  return respond(
    `${head(
      title,
      `<meta name="description" content="${escape(description)}">
<meta property="og:title" content="${escape(title)}">
<meta property="og:description" content="${escape(description)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${SITE}/s/${slug}">
<meta property="og:image" content="${SITE}/img/studio-card.png">
<meta name="twitter:card" content="summary_large_image">
<style>${style}</style>`,
    )}
<body class="studio-body">
${studioPage(config)}
<script type="application/json" id="studio">${studioData(slug, config)}</script>
<script type="module" src="/js/studio-client.js"></script>
</body>
</html>`,
    { style, noindex },
  );
}

/** What clients see when there is no page, or when it is not paid for. */
export function noStudio(studio) {
  return studio
    ? notice(
        `${studio.config.name}’s checker is paused`,
        'Ask the studio, or come back later. If this is your page, open your edit link to turn it on again.',
        404,
      )
    : notice(
        'There is no checker here',
        'Check the address, or ask the studio that gave it to you.',
        404,
      );
}

export function trouble() {
  return notice(
    'The checker is having trouble',
    'This is on our side. Please try again in a minute.',
    500,
  );
}

function notice(title, text, status) {
  return respond(
    `${head(title)}
<body class="studio-body">
<div class="studio"><main class="notice">
<h1>${escape(title)}</h1>
<p>${text}</p>
<p>You can still <a href="/">check a label against your own list</a>. It’s free.</p>
</main></div>
</body>
</html>`,
    { status },
  );
}
