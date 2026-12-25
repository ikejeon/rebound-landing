/** An element with attributes and children. Text is never read as HTML; `on…` adds a listener. */
export function h(tag, attributes = {}, ...children) {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes))
    if (value === null || value === undefined || value === false) continue;
    else if (name.startsWith('on')) element.addEventListener(name.slice(2), value);
    else element.setAttribute(name, value === true ? '' : value);
  element.append(...shown(children));
  return element;
}

/** Puts these children in place of what an element has. */
export const fill = (element, ...children) => element.replaceChildren(...shown(children));

/** Without what a condition left out: the browser would print "false" or "undefined". */
const shown = (children) => children.flat().filter((child) => (child ?? false) !== false);

export const $ = (selector, root = document) => root.querySelector(selector);

export const plural = (count, one, many = one + 's') => `${count} ${count === 1 ? one : many}`;

/** "A", "B" and "C", or the first few and how many more. */
export function listed(names, most = 3) {
  const shown = names.slice(0, names.length > most ? most - 1 : most).map((name) => `“${name}”`);
  if (names.length > shown.length) shown.push(`${names.length - shown.length} more`);
  return shown.length < 2 ? (shown[0] ?? '') : `${shown.slice(0, -1).join(', ')} and ${shown.at(-1)}`;
}

/** Copies text, and says so on the button for a moment. */
export async function copy(text, button) {
  const label = button.textContent;
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = 'Copied';
  } catch {
    window.prompt('Copy this:', text);
  }
  setTimeout(() => (button.textContent = label), 1600);
}

/** What this browser remembers. Private windows can refuse to. */
export const memory = {
  get(name) {
    try {
      return JSON.parse(localStorage.getItem(name));
    } catch {
      return null;
    }
  },
  set(name, value) {
    try {
      if (value === null) localStorage.removeItem(name);
      else localStorage.setItem(name, JSON.stringify(value));
    } catch {
      // The page works without it.
    }
  },
};
