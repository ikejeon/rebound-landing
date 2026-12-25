/**
 * What a studio can put on its page, and the rules for it. The builder uses them to help, and the
 * server to decide. Everything is plain text: the page escapes it.
 */
export const LIMITS = {
  name: 60,
  intro: 280,
  lists: 5,
  listName: 40,
  items: 500,
  itemName: 100,
  note: 200,
  links: 2,
  linkLabel: 40,
  url: 300,
  logo: 140_000,
  total: 250_000,
};

export const ACCENTS = [
  '#0b5d4c',
  '#203c35',
  '#7a3e2b',
  '#8a4b63',
  '#4b4a7c',
  '#2f5d86',
  '#6b6b3a',
  '#2b2b2b',
];

const LOGO = /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
const EMAIL = /^[^\s@<>"'()[\],;:\\?&%]+@[^\s@<>"'()[\],;:\\?&%/]+\.[^\s@<>"'()[\],;:\\?&%/.]{2,}$/;
const PHONE = /^\+?[\d\s().-]{7,30}$/;

/** One line of text without control characters, or '' for anything that is not text. */
export function line(value, limit) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, limit)
    .trim();
}

export function isEmail(value) {
  return typeof value === 'string' && value.length <= 254 && EMAIL.test(value);
}

/** An https address, or null. */
export function webAddress(value) {
  const text = line(value, LIMITS.url + 1);
  if (!text || text.length > LIMITS.url) return null;
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(text) ? text : 'https://' + text);
    if (url.protocol === 'http:') url.protocol = 'https:';
    const isPublic = /\.[a-z][a-z\d-]+$/i.test(url.hostname);
    return url.protocol === 'https:' && isPublic && !url.username && !url.password
      ? url.href
      : null;
  } catch {
    return null;
  }
}

/** Black or white, whichever is easier to read on the color. */
export function textOn(color) {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const c = parseInt(color.slice(at, at + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const light = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return (light + 0.05) / 0.05 > 1.05 / (light + 0.05) ? '#111111' : '#ffffff';
}

/**
 * Reads what a studio entered into `{config, problems}`. Only known fields are kept. Each problem
 * has a `field` and a `message` to show beside it; with any, the page is not saved.
 */
export function readConfig(input) {
  const source = input && typeof input === 'object' ? input : {};
  const problems = [];
  const problem = (field, message) => problems.push({ field, message });

  const config = {
    name: line(source.name, LIMITS.name),
    intro: line(source.intro, LIMITS.intro),
    accent: /^#[0-9a-f]{6}$/i.test(source.accent) ? source.accent.toLowerCase() : ACCENTS[0],
    logo: '',
    email: line(source.email, 254),
    phone: line(source.phone, 30),
    links: [],
    lists: [],
  };
  if (config.name.length < 2) problem('name', 'Enter the name of your studio.');
  if (config.email && !isEmail(config.email))
    problem('email', 'Check this email address, or leave it empty.');
  if (config.phone && !(PHONE.test(config.phone) && config.phone.replace(/\D/g, '').length >= 7))
    problem('phone', 'Check this phone number, or leave it empty.');

  if (source.logo) {
    if (typeof source.logo === 'string' && source.logo.length <= LIMITS.logo && LOGO.test(source.logo))
      config.logo = source.logo;
    else problem('logo', 'Use a PNG, JPEG or WebP image.');
  }

  for (const [i, link] of (Array.isArray(source.links) ? source.links : [])
    .slice(0, LIMITS.links)
    .entries()) {
    const label = line(link?.label, LIMITS.linkLabel);
    const entered = line(link?.url, LIMITS.url + 1);
    if (!label && !entered) continue;
    const url = webAddress(entered);
    if (!url) problem(`link-${i}`, 'Enter a full web address, such as https://example.com/book.');
    else config.links.push({ label: label || new URL(url).hostname.replace(/^www\./, ''), url });
  }

  for (const [i, list] of (Array.isArray(source.lists) ? source.lists : [])
    .slice(0, LIMITS.lists)
    .entries()) {
    const seen = new Set();
    const items = [];
    for (const item of Array.isArray(list?.items) ? list.items : []) {
      const name = line(item?.name, LIMITS.itemName);
      if (!name || seen.has(name.toLowerCase())) continue;
      seen.add(name.toLowerCase());
      const note = line(item?.note, LIMITS.note);
      items.push(note ? { name, note } : { name });
    }
    if (items.length > LIMITS.items)
      problem(`list-${i}`, `A list can hold ${LIMITS.items} names. This one has ${items.length}.`);
    if (!items.length) {
      if (i === 0) problem('list-0', 'Add at least one ingredient that you want clients to avoid.');
      continue;
    }
    config.lists.push({
      name: line(list?.name, LIMITS.listName) || (i ? `List ${i + 1}` : 'Ingredients to avoid'),
      items: items.slice(0, LIMITS.items),
    });
  }
  if (!config.lists.length && !problems.some((p) => p.field === 'list-0'))
    problem('list-0', 'Add at least one ingredient that you want clients to avoid.');
  if (JSON.stringify(config).length > LIMITS.total)
    problem('list-0', 'This is too much for one page. Shorten the notes, or use a smaller logo.');
  return { config, problems };
}
