/**
 * Serves the site on this computer, with its functions and a store in .netlify/: npm run dev
 *
 * It follows public/_headers and public/_redirects as far as this site uses them. Payments need a
 * public address, so try those on a deploy preview.
 */
import { createServer } from 'node:http';
import { mkdir, readFile, readdir } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BlobsServer } from '@netlify/blobs/server';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
};

/** Opens a store in `directory` and points the functions of this process to it. */
export async function openStore(directory) {
  await mkdir(directory, { recursive: true });
  const token = 'local';
  const server = new BlobsServer({ directory, token, logger: () => {} });
  const { port } = await server.start();
  const url = `http://127.0.0.1:${port}`;
  process.env.NETLIFY_BLOBS_CONTEXT = Buffer.from(
    JSON.stringify({ edgeURL: url, uncachedEdgeURL: url, token, siteID: 'local' }),
  ).toString('base64');
  return server;
}

/** The parameters of a path such as /s/:slug, or null when the address is another one. */
function match(pattern, path) {
  const wanted = pattern.split('/');
  const given = path.replace(/(?<=.)\/$/, '').split('/');
  if (wanted.length !== given.length) return null;
  const params = {};
  for (const [i, part] of wanted.entries())
    if (part.startsWith(':')) params[part.slice(1)] = decodeURIComponent(given[i]);
    else if (part !== given[i]) return null;
  return params;
}

/** Loads the functions, and returns what answers a request to them, or null for other addresses. */
export async function loadFunctions() {
  const directory = join(ROOT, 'netlify/functions');
  const files = (await readdir(directory)).filter((name) => name.endsWith('.mjs'));
  const functions = await Promise.all(files.map((name) => import(join(directory, name))));
  return async (request) => {
    const { pathname } = new URL(request.url);
    for (const { config, default: run } of functions)
      for (const pattern of [config.path ?? []].flat()) {
        const params = match(pattern, pathname);
        const method = config.method ?? request.method;
        if (params && method === request.method) return run(request, { params, ip: '127.0.0.1' });
      }
    return null;
  };
}

/** The rules of a _headers or _redirects file that apply to a path. */
async function rules() {
  const read = (name) => readFile(join(ROOT, 'public', name), 'utf8').catch(() => '');
  const covers = (pattern, path) =>
    pattern.endsWith('*') ? path.startsWith(pattern.slice(0, -1)) : pattern === path;
  const headers = [];
  for (const line of (await read('_headers')).split('\n')) {
    if (/^\//.test(line)) headers.push([line.trim(), []]);
    const header = /^\s+([\w-]+):\s*(.+)$/.exec(line);
    if (header) headers.at(-1)[1].push([header[1], header[2]]);
  }
  const redirects = (await read('_redirects'))
    .split('\n')
    .map((line) => line.trim().split(/\s+/))
    .filter(([from]) => from?.startsWith('/'));
  return {
    headers: (path) =>
      headers.filter(([pattern]) => covers(pattern, path)).flatMap(([, values]) => values),
    redirect: (path) => redirects.find(([from]) => covers(from, path)),
  };
}

async function file(path) {
  const base = join(ROOT, 'public', normalize(path));
  if (!base.startsWith(join(ROOT, 'public'))) return null;
  for (const name of path.endsWith('/') ? ['index.html'] : ['', '.html', '/index.html'])
    try {
      const full = path.endsWith('/') ? join(base, name) : base + name;
      return { data: await readFile(full), type: TYPES[extname(full)] ?? 'application/octet-stream' };
    } catch {
      // Try the next name.
    }
  return null;
}

export async function serve(port = 0) {
  const [functions, { headers, redirect }] = await Promise.all([loadFunctions(), rules()]);
  const answer = async (request) => {
    const path = new URL(request.url).pathname;
    const answered = await functions(request);
    if (answered) return answered;
    const found = await file(decodeURIComponent(path));
    const moved = found ? null : redirect(path);
    if (moved)
      return new Response(null, { status: Number(moved[2] ?? 301), headers: { Location: moved[1] } });
    if (request.method === 'POST') return new Response(null, { status: 204 }); // Netlify Forms.
    const { data, type } = found ?? (await file('/404.html')) ?? { data: 'Not found', type: 'text/plain' };
    return new Response(data, {
      status: found ? 200 : 404,
      headers: [['Content-Type', type], ...headers(path)],
    });
  };
  const server = createServer(async (incoming, outgoing) => {
    const chunks = [];
    for await (const chunk of incoming) chunks.push(chunk);
    const request = new Request(`http://${incoming.headers.host}${incoming.url}`, {
      method: incoming.method,
      headers: Object.entries(incoming.headers).filter(([name]) => !name.startsWith(':')),
      body: chunks.length ? Buffer.concat(chunks) : undefined,
    });
    const response = await answer(request).catch(
      (error) => new Response(String(error.stack), { status: 500 }),
    );
    outgoing.writeHead(response.status, Object.fromEntries(response.headers));
    outgoing.end(Buffer.from(await response.arrayBuffer()));
  });
  await new Promise((resolve) => server.listen(port, '127.0.0.1', resolve));
  return server;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await openStore(join(ROOT, '.netlify/local-store'));
  const server = await serve(Number(process.env.PORT ?? 8888));
  console.log(`http://localhost:${server.address().port}`);
}
