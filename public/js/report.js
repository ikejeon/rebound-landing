/** The products that a client checked, as a message to the studio. */

/**
 * The answers as text. When all of it would be longer than `most`, the ingredient lists go first,
 * then details. The name of a product and its answer are left out last, and the text says so.
 */
export function report(products, studio, several, most = Infinity) {
  const intro = `I checked ${products.length === 1 ? 'a product' : `${products.length} products`} with the list of ${studio}.`;
  const parts = products.map((product, i) => ({
    head: [
      '',
      `${i + 1}. ${product.name.trim() || 'Product'}${several ? ` (${product.title})` : ''}`,
      `${product.answer}.`,
    ],
    details: [
      ...product.found.map((line) => `- ${line}`),
      ...(product.unread.length ? [`Not recognized: ${product.unread.join(', ')}`] : []),
      // A tab from before this was kept doesn't have it.
      ...(product.unknown?.length ? [`Not compared, from your list: ${product.unknown.join(', ')}`] : []),
    ],
    label: [`Ingredients: ${product.text.replace(/\s+/g, ' ')}`],
  }));
  const whole = write([intro, ...parts.flatMap(({ head, details, label }) => [...head, ...details, ...label])]);
  if (whole.length <= most) return whole;

  const note = '\nSome details didn’t fit in this message.';
  let room = most - intro.length - note.length;
  const fits = (lines) => {
    const length = lines.join('\n').length + 1;
    if (length > room) return false;
    room -= length;
    return true;
  };
  const cut = parts.findIndex(({ head }) => !fits(head));
  const shown = cut < 0 ? parts : parts.slice(0, cut);
  const detailed = new Set(shown.filter(({ details }) => details.length && fits(details)));
  const isCut = cut >= 0 || shown.some((part) => part.details.length && !detailed.has(part));
  return write([
    intro,
    ...shown.flatMap((part) => [...part.head, ...(detailed.has(part) ? part.details : [])]),
    ...(cut >= 0 ? ['', `And ${products.length - cut} more.`] : []),
    ...(isCut ? [note] : []),
  ]);
}

const write = (lines) => lines.join('\n');

const entries = (text) => text.toLowerCase().split(/[,;•\n]+/).map((entry) => entry.trim()).filter(Boolean);

/** Whether one label is the other with at most one entry corrected, added or removed. */
export function isCorrection(before, after) {
  const [a, b] = [entries(before), entries(after)];
  if (Math.abs(a.length - b.length) > 1 || Math.min(a.length, b.length) < 3) return false;
  let start = 0;
  while (start < Math.min(a.length, b.length) && a[start] === b[start]) start++;
  let end = 0;
  while (end < Math.min(a.length, b.length) - start && a.at(-1 - end) === b.at(-1 - end)) end++;
  return Math.max(a.length, b.length) - start - end <= 1;
}
