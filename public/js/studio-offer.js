/** The page that offers studios a page of their own, and makes it. */
import { $, fill, h, memory } from './dom.js';
import { startBuilder } from './studio-builder.js';

const DRAFT = 'rebound-studio-draft';
const PAGES = 'rebound-studios';

const FINISH = `
<h2>Make it live</h2>
<div class="field"><label for="owner-email">Your email</label>
<input id="owner-email" type="email" autocomplete="email" maxlength="254" required>
<span class="hint">So that we can reach you about your page. Clients don’t see it.</span>
<span class="problem" data-field="owner" hidden></span></div>
<p class="small">Free for 14 days, without a card. If you don’t subscribe, the page switches off and nothing is charged. By making a page you agree to the <a href="/terms-of-service" target="_blank">terms</a>.</p>
<p><button class="button" type="submit">Make my page</button></p>
<p class="problem" id="create-problem" role="alert" hidden></p>`;

const form = $('#builder');
const draft = memory.get(DRAFT);
let owner = draft?.owner ?? '';
const builder = startBuilder(form, {
  config: draft?.config ?? null,
  finish: FINISH,
  // A logo can be too large to keep.
  changed: (config) => memory.set(DRAFT, { config: { ...config, logo: '' }, owner }),
});
const email = $('#owner-email', form);
email.value = owner;
email.addEventListener('input', () => {
  owner = email.value;
  memory.set(DRAFT, { config: { ...builder.entered(), logo: '' }, owner });
});

form.noValidate = true;
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = $('button[type=submit]', form);
  const problem = $('#create-problem', form);
  problem.hidden = true;
  builder.complain([]);
  button.disabled = true;
  try {
    await builder.settle();
  } catch (error) {
    problem.textContent = error.message;
    problem.hidden = false;
    button.disabled = false;
    return;
  }
  try {
    const response = await fetch('/api/studio', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ config: builder.entered(), email: owner.trim() }),
    });
    const made = await response.json();
    if (!response.ok) {
      builder.complain(made.problems ?? []);
      if (!made.problems) {
        problem.textContent = made.message;
        problem.hidden = false;
      }
      return;
    }
    const { slug, key, config } = made;
    memory.set(PAGES, [{ slug, key, name: config.name }, ...(memory.get(PAGES) ?? [])]);
    memory.set(DRAFT, null);
    await tell(made);
    location.assign(`/studio/edit/?new=1#${slug}.${key}`);
  } catch {
    problem.textContent = 'The page could not be made. Check your connection and try again.';
    problem.hidden = false;
  } finally {
    button.disabled = false;
  }
});

/** Lets the people behind Rebound know, through a form of the site. The page exists either way. */
async function tell({ slug, email: address, config }) {
  const body = new URLSearchParams({
    'form-name': 'studio-trial',
    studio: config.name,
    email: address,
    page: `${location.origin}/s/${slug}`,
  });
  await Promise.race([
    fetch('/', { method: 'POST', body }).catch(() => {}),
    new Promise((resolve) => setTimeout(resolve, 2500)),
  ]);
}

const pages = memory.get(PAGES) ?? [];
if (pages.length)
  fill(
    $('#your-pages'),
    'Your pages: ',
    ...pages.flatMap(({ slug, key, name }, i) => [
      i ? ', ' : '',
      h('a', { href: `/studio/edit/#${slug}.${key}` }, name),
    ]),
  );
