/** The names in a list that someone pastes. */
import { splitIngredients } from './engine.js';
import { LIMITS } from './studio-config.js';

const GROUP = /^([^()[\]]*\p{L}[^()[\]]*)[([](.+)[)\]]\W*$/su;

/** Also from a table, with numbering, or with ratings beside them. */
export function listItems(text) {
  const items = [];
  for (const part of splitIngredients(text.replace(/\t+/g, '\n'))) {
    const name = part.replace(/^\s*(?:[-–—*+]|\(?\d{1,3}[.)]\s)\s*/, '').trim();
    const [, group, members] = (name.length > LIMITS.itemName && GROUP.exec(name)) || [];
    // "Sulfates (SLS, SLES)" is one name on a list. When it's too long for one, it becomes several.
    if (members) items.push(...listItems(group), ...listItems(members));
    else if (/\p{L}{2}/u.test(name) || /\p{L}.*\d/u.test(name)) items.push(name);
  }
  return items;
}
