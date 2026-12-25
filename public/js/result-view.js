/** Shows what a check found: the answer, the reasons for it, and the label with its marks. */
import { h, listed, plural } from './dom.js';

/** Why an entry was found. `own` is for people who check against a list of their own. */
export function reason({ how, avoided, meant, one, many }, own) {
  const name = `“${avoided}”`;
  switch (how) {
    case 'same':
      return own ? 'You avoid it.' : 'It is on the list.';
    case 'alias':
      return `Another name for ${name}, which ${own ? 'you avoid' : 'is on the list'}.`;
    case 'group':
      return `It is ${one}, and ${own ? `you avoid ${many}` : `${many} are on the list`}.`;
    case 'words':
      return `Covered by ${name} on ${own ? 'your' : 'the'} list.`;
    case 'relative':
      return `It is ${one}. ${own ? `You avoid ${name}` : `${name} is on the list`}, so decide whether this counts.`;
    case 'blend':
      return `A blend that can contain ${name} without naming it.`;
    case 'misread':
      return `This may be ${meant ? `“${meant}”, another name for ${name},` : name} with a typo. Compare it with the product.`;
    default:
      return `It contains ${name}, but it may be a different ingredient.`;
  }
}

/**
 * The kind of answer: `avoid`, `check`, `partial` when something could not be compared, or `clear`.
 * A studio hears about unclear names on its list in the builder; its clients can't change them.
 */
export function verdictOf({ found, unread, unknown, broad }, own) {
  if (found.some((entry) => entry.kind === 'avoid')) return 'avoid';
  if (found.length) return 'check';
  return unread.length || broad.length || (own && unknown.length) ? 'partial' : 'clear';
}

export function headline(summary, own) {
  const { found, unread, unknown, broad } = summary;
  const what = own ? 'you avoid' : 'on the list';
  switch (verdictOf(summary, own)) {
    case 'avoid':
      return `Has ${plural(found.filter((entry) => entry.kind === 'avoid').length, 'ingredient')} ${what}`;
    case 'check':
      return `Take a closer look at ${plural(found.length, 'name')}`;
    case 'partial':
      if (unread.length)
        return `Nothing ${what} found, but ${plural(unread.length, 'name')} couldn’t be read`;
      return own && unknown.length
        ? `Nothing found, but ${plural(unknown.length, 'name')} on your list couldn’t be checked`
        : `Nothing ${what} found by name`;
    default:
      return `Nothing ${what} found`;
  }
}

/**
 * Fills `section` with the summary of a check. `listSize` is how many names it was compared with,
 * `notes` holds what a studio says about names on its list, `onCorrect` replaces a misread name,
 * `actions` are shown below the answer, and `move` brings it into view.
 */
export function showResult(section, summary, options) {
  const { own = false, listSize, notes = new Map(), onCorrect, actions = [], move = true } = options;
  const { found, unread, unknown, broad, label } = summary;
  const kind = verdictOf(summary, own);

  const answer = h(
    'div',
    { class: `verdict ${kind}` },
    h('h2', { id: 'verdict' }, headline(summary, own)),
    h(
      'p',
      {},
      `Compared ${plural(label.length, 'ingredient')} with ${plural(listSize, 'name')} on ${own ? 'your' : 'the'} list.`,
    ),
  );
  const findings = h(
    'ol',
    { class: 'findings' },
    found.map((entry, i) => finding(entry, i + 1, own, notes)),
  );
  const marked = [
    h('h3', {}, found.length || unread.length ? 'The label, marked' : 'The label as it was read'),
    h(
      'div',
      { class: 'paper' },
      h('p', { class: 'paper-title' }, 'Ingredients'),
      h('p', { class: 'label-text' }, label.flatMap((entry, i) => [i ? ', ' : '', marking(entry)])),
    ),
  ];
  const unclear = unread.length > 0 && [
    h('h3', {}, 'Not recognized'),
    h(
      'p',
      {},
      'We couldn’t match these to an ingredient. They could be typos, or names that only this brand uses.',
    ),
    h(
      'ul',
      { class: 'unread-list' },
      unread.map(({ text, suggestion }) =>
        h(
          'li',
          {},
          h('span', {}, text),
          suggestion &&
            h(
              'button',
              { type: 'button', class: 'link-button', onclick: () => onCorrect(text, suggestion) },
              `Read as “${suggestion}”`,
            ),
        ),
      ),
    ),
  ];
  const missing =
    own &&
    unknown.length > 0 &&
    h(
      'p',
      { class: 'caveat' },
      `Labels don’t use ${listed(unknown)}, so ${unknown.length === 1 ? 'it' : 'they'} couldn’t be checked. Try the name printed on a product.`,
    );
  const wide =
    broad.length > 0 &&
    h(
      'p',
      { class: 'caveat' },
      `Names alone can’t rule out ${listed(broad)}: ingredients made from ${broad.length === 1 ? 'it' : 'them'} can be called something else.`,
    );
  const caveat = h(
    'p',
    { class: 'small caveat' },
    'This compares names only. It can’t tell how your skin will react, and brands change what they put in, so check the package you buy.',
  );
  section.replaceChildren(
    h(
      'div',
      { class: 'side' },
      answer,
      found.length > 0 && findings,
      missing,
      wide,
      actions.length > 0 && h('div', { class: 'actions' }, actions),
      caveat,
    ),
    h('div', { class: 'side' }, marked, unclear || []),
  );
  section.hidden = false;
  if (move) {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    section.focus({ preventScroll: true });
    section.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
  }
  return kind;
}

function finding({ text, kind, reasons }, number, own, notes) {
  const [first, ...others] = reasons;
  const rest = others.map((other) => other.avoided);
  const said = reasons.map(({ avoided }) => notes.get(avoided)).filter(Boolean);
  return h(
    'li',
    { class: kind, id: `finding-${number}` },
    h('span', { class: 'name' }, text),
    reason(first, own),
    rest.length > 0 && ` ${own ? 'Your' : 'The'} list also covers it as ${listed(rest)}.`,
    said.map((note) => h('p', { class: 'note' }, note)),
  );
}

function marking({ text, mark, number }) {
  if (!mark) return text;
  return h(
    'mark',
    { class: mark },
    text,
    number && h('sup', {}, h('span', { 'aria-hidden': 'true' }, String(number))),
  );
}
