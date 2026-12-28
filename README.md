# Rebound website

The site at [rebound-ai.com](https://rebound-ai.com):

- **The free checker** (`/`). Paste a label and see what it contains of the things you avoid. It
  runs in the browser and sends nothing to a server.
- **Rebound Studio** (`/studio/`). A skincare studio makes a checker page with its own avoid list,
  name and logo at `/s/<page>`. It is free for 14 days, then a subscription through Stripe.
- **Guides** (`/guides/`) to the names that labels use.

The phone app and its API are in [rebound_V2](https://github.com/ikejeon/rebound_V2).

## Run it

Needs Node 22 or later.

```sh
npm ci
npm run dev   # http://localhost:8888, with the functions and a store in .netlify/
npm test
```

There is no build step. Netlify serves `public/` and runs `netlify/functions/`; it runs the tests
before each deploy. [docs/LAUNCH.md](docs/LAUNCH.md) lists what to set up once.

## How it fits together

| Where | What |
| --- | --- |
| `public/js/engine.js`, `avoid.js` | Reads a label and compares it with a list, exactly as the Java backend does |
| `public/js/checklist.js`, `everyday.js` | Adds the names that people write on lists of their own: "cocoa butter", "algae", "octyl palmitate" |
| `public/js/worker.js`, `ask.js` | Run the checker away from the page |
| `public/js/home.js` | The free checker |
| `public/js/studio-page.js`, `studio-client.js` | A studio's page: its HTML, made on the server, and what it does in the browser |
| `public/js/studio-builder.js`, `studio-offer.js`, `studio-edit.js` | Making and changing a page |
| `public/js/plan.js` | The price and the trial. The pages repeat them as text, and a test compares the two |
| `netlify/lib/studios.mjs` | All rules about pages, trials, subscriptions and counts |
| `scripts/setup-stripe.mjs`, `scripts/studios.mjs` | Tools for whoever runs the site |
| `archive/` | The old site. It isn't served |

### Names

`public/data/names.txt` comes from the reviewed ingredient names in rebound_V2, which describes how
to make it. `tests/recorded-results.json` holds results that both checkers must give. When you
change how names are matched, change both, and record the results again in rebound_V2.

### Rules for the text

- A page says "contains", "not found" or "couldn't be read". It never calls a product safe.
- No testimonials, numbers or results that aren't real and documented.
- Facts about ingredients and laws link to their source.
- Whatever the site stores is in the privacy policy.

## Data

Ingredient names are adapted from the European Commission's glossary
([2022/677](http://data.europa.eu/eli/dec_impl/2022/677/oj), © European Union,
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)). The font is
[Archivo](https://github.com/Omnibus-Type/Archivo) (SIL Open Font License), and
`public/js/vendor/uqr.js` is [uqr](https://github.com/unjs/uqr) (MIT).
